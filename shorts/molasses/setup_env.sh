#!/usr/bin/env bash
# Rebuild the out-of-workspace render/encode toolchain in /tmp/envtest.
# /tmp is wiped whenever the sandbox resets, so run this first after any reset:
#   bash setup_env.sh
#   export PATH="/tmp/envtest/bin:$PATH" PYTHONPATH=/tmp/envtest/py
# Then:  RESUME=1 python3 render_kaleido.py frames 0-329   (batch ~330 frames; ~2.5-2.8 s/frame, 2 workers)
#        bash finish.sh "Swedens Doomed Warship Vasa 1628"  (-> final/*.mp4 + final/qa_sheet.jpg)
set -e
mkdir -p /tmp/envtest/py /tmp/envtest/kaleido /tmp/envtest/bin /tmp/envtest/js
python3 -m pip install -q --target /tmp/envtest/py numpy==2.4.6 pillow==13.0.0 imageio-ffmpeg==0.8.2
python3 -m pip install -q --target /tmp/envtest/kaleido kaleido==0.2.1   # bundled HeadlessChrome 88 + SwiftShader WebGL2
FF=$(PYTHONPATH=/tmp/envtest/py python3 -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())")
ln -sf "$FF" /tmp/envtest/bin/ffmpeg
cd /tmp/envtest/js && npm init -y >/dev/null 2>&1 && npm i --no-audit --no-fund @ffprobe-installer/ffprobe >/dev/null
FP=$(find /tmp/envtest/js/node_modules/@ffprobe-installer -name ffprobe -type f | head -1)
chmod +x "$FP" && ln -sf "$FP" /tmp/envtest/bin/ffprobe
/tmp/envtest/bin/ffmpeg -version 2>&1 | head -1
/tmp/envtest/bin/ffprobe -version 2>&1 | head -1
ls -la /tmp/envtest/kaleido/kaleido/executable/kaleido
echo "Toolchain ready: export PATH=\"/tmp/envtest/bin:\$PATH\" PYTHONPATH=/tmp/envtest/py"
