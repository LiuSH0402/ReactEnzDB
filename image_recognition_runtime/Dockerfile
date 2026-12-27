FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1 PIP_DISABLE_PIP_VERSION_CHECK=1 \
    TF_CPP_MIN_LOG_LEVEL=3 TF_ENABLE_ONEDNN_OPTS=0 \
    OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1 \
    TF_NUM_INTRAOP_THREADS=2 TF_NUM_INTEROP_THREADS=1 \
    CUDA_VISIBLE_DEVICES=-1 PYSTOW_HOME=/models
WORKDIR /service
RUN pip install --no-cache-dir --index-url https://pypi.tuna.tsinghua.edu.cn/simple tensorflow-cpu==2.15.1 \
    opencv-python-headless==4.10.0.84 efficientnet==1.1.1 pystow==0.7.0 \
    pillow-heif==0.18.0 selfies==2.1.2 pyyaml==6.0.2 \
    'pillow>=12,<13' 'fastapi>=0.121,<1' 'uvicorn>=0.34,<1' rdkit==2026.3.5 \
    && pip install --no-cache-dir --no-deps --index-url https://pypi.org/simple decimer==2.8.1
COPY . /service
RUN useradd --uid 10001 --create-home recognizer
USER recognizer
EXPOSE 8004
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8004", "--workers", "1", "--no-access-log"]
