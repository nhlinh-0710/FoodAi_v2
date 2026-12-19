FROM python:3.11-slim-trixie
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get -y upgrade && apt-get clean && rm -rf /var/lib/apt/lists/*
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 YOLO_CONFIG_DIR=/tmp/Ultralytics YOLO_OFFLINE=true OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2
WORKDIR /app
COPY requirements.txt .
RUN --mount=type=secret,id=ca \
    if test -s /run/secrets/ca; then export PIP_CERT=/run/secrets/ca; fi; \
    python -m pip install --upgrade pip==26.3.1 setuptools==84.2.1 && \
    pip install --index-url https://download.pytorch.org/whl/cpu torch==2.16.0+cpu torchvision==0.29.1+cpu && \
    pip install -r requirements.txt && \
    pip check && python -c 'import ultralytics,cv2'
COPY app app
COPY models/*.pt models/
RUN echo '4fe690e1116e20e9f3b29f83209c9c775f16dbacec1a9bf85733ea2ffa5ed46d  models/foodai-yolov8-seg-v1.pt' | sha256sum -c - && chmod -R a+rX /app
USER 10001
HEALTHCHECK --interval=10s --timeout=5s --start-period=40s CMD python -c "import json,urllib.request; d=json.load(urllib.request.urlopen('http://127.0.0.1:8000/health',timeout=4));assert d['model_loaded'] and d['class_count']==20 and d['model_task']=='segment'"
CMD ["uvicorn","app.main:app","--host","0.0.0.0","--port","8000","--workers","1"]
