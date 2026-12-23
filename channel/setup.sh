#!/usr/bin/env bash
# One-time setup on a fresh machine: the 3D library, caption font, the narration voice and the word-timing model.
# Chromium + Playwright and ffmpeg must already be installed (they are in Claude's cloud machine).
set -euo pipefail
cd "$(dirname "$0")"
npm ci --silent
pip install -q kokoro-onnx==0.6.1 soundfile sherpa-onnx==2.0.4
mkdir -p .cache
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s ".cache/$f" ] || curl -sSL --fail -o ".cache/$f" "$base/$f"
done
# a small speech-to-text model that finds where every word is spoken, so captions and pictures land on the voice
asr=sherpa-onnx-nemo-parakeet_tdt_ctc_110m-en-36000-int8
if [ ! -s .cache/asr/model.int8.onnx ]; then
  mkdir -p .cache/asr
  curl -sSL --fail "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$asr.tar.bz2" | tar xj -C .cache/asr --strip-components=1 "$asr/model.int8.onnx" "$asr/tokens.txt"
fi
echo "setup done"
