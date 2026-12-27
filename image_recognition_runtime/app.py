"""Single-image recognition with a bounded, idle-released DECIMER worker."""
import asyncio,io,json,os,selectors,signal,subprocess,sys,tempfile,threading,time,warnings
from pathlib import Path
from fastapi import FastAPI,Request
from fastapi.responses import JSONResponse
from PIL import Image,ImageOps,ImageStat,UnidentifiedImageError
from rdkit import Chem,RDLogger
from rdkit.Chem import rdDepictor

MAX_BYTES=4*1024*1024
Image.MAX_IMAGE_PIXELS=12_000_000
RDLogger.DisableLog('rdApp.*')
MODEL_ROOT=Path(os.environ.get('PYSTOW_HOME','/models'))
IDLE_SECONDS=int(os.environ.get('IMAGE_RECOGNITION_IDLE_SECONDS','120'))
app=FastAPI(docs_url=None,redoc_url=None,openapi_url=None)
lock=threading.Lock();worker=None;last_used=0.0

class RecognitionError(Exception):
    def __init__(self,message,status=422):super().__init__(message);self.status=status

def stop_worker():
    global worker
    if worker is not None:
        try:os.killpg(worker.pid,signal.SIGKILL)
        except ProcessLookupError:pass
        worker.wait(timeout=10)
        worker.stdin.close();worker.stdout.close();worker=None

def read_worker(timeout,cancelled=None):
    with selectors.DefaultSelector() as selector:
        selector.register(worker.stdout,selectors.EVENT_READ)
        deadline=time.monotonic()+timeout
        while not selector.select(min(1,max(0,deadline-time.monotonic()))):
            if cancelled is not None and cancelled.is_set():
                stop_worker();raise RecognitionError('Recognition was cancelled.',499)
            if time.monotonic()>=deadline:
                stop_worker();raise RecognitionError('Recognition took too long. Try a smaller, clearer crop.',504)
        line=worker.stdout.readline()
    if not line:
        stop_worker();raise RecognitionError('Image recognition is temporarily unavailable. You can draw the structure instead.',503)
    try:return json.loads(line)
    except ValueError:
        stop_worker();raise RecognitionError('The image could not be recognized. Try another crop or draw the structure.')

def ensure_worker(cancelled=None):
    global worker
    if worker is None or worker.poll() is not None:
        if worker is not None:stop_worker()
        worker=subprocess.Popen([sys.executable,str(Path(__file__).with_name('worker.py'))],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,bufsize=1,start_new_session=True)
        if not read_worker(90,cancelled).get('ready'):raise RecognitionError('Image recognition is temporarily unavailable.',503)

def canonical_result(smiles):
    if not isinstance(smiles,str) or not smiles or len(smiles)>2000:raise RecognitionError('No usable molecule was recognized. Try a clearer crop or draw the structure.')
    molecule=Chem.MolFromSmiles(smiles)
    if molecule is None or molecule.GetNumAtoms()<1 or molecule.GetNumAtoms()>200 or any(atom.GetAtomicNum()==0 for atom in molecule.GetAtoms()):
        raise RecognitionError('The structure could not be read reliably. Try a clearer crop or draw it manually.')
    if len(Chem.GetMolFrags(molecule))!=1:raise RecognitionError('Use a crop containing one molecule. Multiple structures and reaction schemes are not supported.')
    rdDepictor.Compute2DCoords(molecule)
    return dict(smiles=Chem.MolToSmiles(molecule,isomericSmiles=True),molblock=Chem.MolToMolBlock(molecule),engine='DECIMER',engine_version='2.8.1',needs_review=True)

def recognize(data,cancelled=None):
    global last_used
    if not lock.acquire(blocking=False):raise RecognitionError('The recognizer is busy. Please try again shortly.',429)
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error',Image.DecompressionBombWarning)
            try:
                image=Image.open(io.BytesIO(data))
                if image.format not in ('PNG','JPEG','WEBP'):raise RecognitionError('Use a PNG, JPG or WebP image.',415)
                if min(image.size)<32 or max(image.size)>4096 or image.width*image.height>12_000_000:raise RecognitionError('Use a clear crop between 32 and 4096 pixels per side.',413)
                image=ImageOps.exif_transpose(image).convert('RGBA')
                background=Image.new('RGBA',image.size,'white');background.alpha_composite(image);image=background.convert('RGB')
                if ImageStat.Stat(image.convert('L')).stddev[0]<2:raise RecognitionError('The image appears blank. Use a clear crop of one chemical structure.')
            except RecognitionError:raise
            except (UnidentifiedImageError,OSError,ValueError,Image.DecompressionBombWarning,Image.DecompressionBombError):raise RecognitionError('This file is not a readable PNG, JPG or WebP image.',415)
        with tempfile.TemporaryDirectory(prefix='reactenz-ocr-') as folder:
            file=Path(folder)/'structure.png';image.save(file)
            ensure_worker(cancelled);worker.stdin.write(json.dumps({'path':str(file)})+'\n');worker.stdin.flush()
            result=read_worker(60,cancelled)
            if result.get('error'):raise RecognitionError('The image could not be recognized. Try a clearer crop or draw the structure.')
            return canonical_result(result.get('smiles'))
    finally:last_used=time.monotonic();lock.release()

def release_idle_worker():
    while True:
        time.sleep(10)
        if lock.acquire(blocking=False):
            try:
                if worker is not None and time.monotonic()-last_used>IDLE_SECONDS:stop_worker()
            finally:lock.release()
threading.Thread(target=release_idle_worker,daemon=True).start()

@app.exception_handler(RecognitionError)
async def recognition_error(_request,error):return JSONResponse({'error':str(error)},status_code=error.status,headers={'Cache-Control':'no-store'})

@app.get('/health')
def health():
    ready=(MODEL_ROOT/'DECIMER-V2/DECIMER_model/saved_model.pb').is_file()
    return JSONResponse({'status':'ok' if ready else 'unavailable','engine':'DECIMER','model_loaded':worker is not None and worker.poll() is None},status_code=200 if ready else 503)

@app.post('/recognize')
async def predict(request:Request):
    if request.headers.get('content-type','').split(';')[0] not in ('image/png','image/jpeg','image/webp'):raise RecognitionError('Use a PNG, JPG or WebP image.',415)
    data=bytearray()
    async for chunk in request.stream():
        if len(data)+len(chunk)>MAX_BYTES:raise RecognitionError('The image must be 4 MB or smaller.',413)
        data.extend(chunk)
    if not data:raise RecognitionError('Choose a structure image first.',400)
    cancelled=threading.Event()
    job=asyncio.create_task(asyncio.to_thread(recognize,bytes(data),cancelled))
    try:
        while not job.done():
            await asyncio.wait({job},timeout=.5)
            if await request.is_disconnected():cancelled.set()
        result=await job
    except asyncio.CancelledError:
        cancelled.set()
        raise
    return JSONResponse(result,headers={'Cache-Control':'no-store'})
