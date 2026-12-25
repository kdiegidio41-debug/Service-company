#!/usr/bin/env bash
# One-time setup on a fresh machine: the 3D library, caption font, the narration voice and the word-timing model.
# Chromium + Playwright and ffmpeg must already be installed (they are in Claude's cloud machine).
set -euo pipefail
cd "$(dirname "$0")"
npm ci --silent
pip install -q kokoro-onnx==0.6.1 soundfile sherpa-onnx==2.0.4 numpy pillow
mkdir -p .cache
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  [ -s ".cache/$f" ] || { curl -sSL --fail -o ".cache/$f.part" "$base/$f" && mv ".cache/$f.part" ".cache/$f"; }
done
# a small speech-to-text model that finds where every word is spoken, so captions and pictures land on the voice
asr=sherpa-onnx-nemo-parakeet_tdt_ctc_110m-en-36000-int8
if [ ! -s .cache/asr/model.int8.onnx ] || [ ! -s .cache/asr/tokens.txt ]; then
  tmp=$(mktemp -d .cache/asr-XXXXXX)
  curl -sSL --fail -o "$tmp/a.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$asr.tar.bz2"
  tar xjf "$tmp/a.tar.bz2" -C "$tmp" --wildcards '*/model.int8.onnx' '*/tokens.txt'
  mkdir -p .cache/asr
  find "$tmp" \( -name model.int8.onnx -o -name tokens.txt \) -exec mv {} .cache/asr/ \;
  rm -rf "$tmp"
fi
# The natural voices (Qwen3-TTS, Apache 2.0) take about 11 GB, so they're only installed when they're used:  bash setup.sh natural
if [ "${1:-}" = natural ] || grep -q '^VOICE = "qwen:' tools/voice.py; then
  q="${QWEN_DIR:-.cache/qwen}"; m=Qwen3-TTS-12Hz-1.7B-CustomVoice; hf=https://huggingface.co
  mkdir -p "$q"
  if ! "$q/venv/bin/python" -I -c "import qwen_tts" >/dev/null 2>&1; then
    command -v uv >/dev/null || pip install -q uv
    uv venv -q --clear --python 3.12 "$q/venv"
    VIRTUAL_ENV="$(cd "$q" && pwd)/venv" uv pip install -q torch==2.16.0 torchaudio==2.11.1 transformers==4.57.3 qwen-tts==0.1.1
  fi
  curl -sSL --fail --retry 6 --retry-all-errors --retry-delay 10 "$hf/api/models/Qwen/$m" -o "$q/files.json"
  files=$(python3 -c "import json,sys; print(*[f['rfilename'] for f in json.load(open(sys.argv[1]))['siblings'] if not f['rfilename'].startswith('.')], sep='\n')" "$q/files.json")
  for f in $files; do      # the site sometimes answers "too many requests", so wait and try again
    [ -s "$q/$m/$f" ] && continue
    mkdir -p "$(dirname "$q/$m/$f")"
    curl -sSL --fail --retry 6 --retry-all-errors --retry-delay 10 -o "$q/$m/$f.part" "$hf/Qwen/$m/resolve/main/$f"
    mv "$q/$m/$f.part" "$q/$m/$f"
  done
fi
echo "setup done"
