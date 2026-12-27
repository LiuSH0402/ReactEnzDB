"""Private, restartable inference process. Only the supervisor writes to stdin."""
import json,sys,time
import DECIMER

DECIMER.load_models()
print(json.dumps({'ready': True}),flush=True)
for line in sys.stdin:
    request=json.loads(line)
    try:
        started=time.monotonic()
        smiles=DECIMER.predict_SMILES(request['path'])
        print(json.dumps({'smiles':smiles,'inference_seconds':round(time.monotonic()-started,3)}),flush=True)
    except Exception:
        print(json.dumps({'error':'recognition_failed'}),flush=True)
