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
# The natural voices are big, so only the ones a video uses get installed: the channel's voice (VOICE in tools/voice.py) and every program named here:
#   bash setup.sh vox          VoxCPM2, the channel's voice since Dec 27, 2026: about 12 GB
#   bash setup.sh natural      Qwen3-TTS, the voices "qwen:" and "calm:": about 11 GB
#   bash setup.sh phonon       and  bash setup.sh supertonic: small ones, used by five of the fifteen voices on the owner's page
model() {   # model <owner/name> <folder>: every file of a model. The site sometimes answers "too many requests", so wait and try again
  local hf=https://huggingface.co f files
  mkdir -p "$2"
  curl -sSL --fail --retry 6 --retry-all-errors --retry-delay 10 "$hf/api/models/$1" -o "$2/files.json"
  files=$(python3 -c "import json,sys; print(*[f['rfilename'] for f in json.load(open(sys.argv[1]))['siblings'] if not f['rfilename'].startswith(('.', 'img/', 'audio_samples/'))], sep='\n')" "$2/files.json")
  for f in $files; do
    [ -s "$2/$f" ] && continue
    mkdir -p "$(dirname "$2/$f")"
    curl -sSL --fail --retry 6 --retry-all-errors --retry-delay 10 -o "$2/$f.part" "$hf/$1/resolve/main/$f"
    mv "$2/$f.part" "$2/$f"
  done
}
packages() {   # packages <folder> <pip packages ...>: a Python of its own, because the programs need different versions
  local d="$1"; shift
  [ "$(cat "$d/packages.txt" 2>/dev/null)" = "$*" ] && return      # written when an install has finished, so a broken one starts over
  command -v uv >/dev/null || pip install -q uv
  mkdir -p "$(dirname "$d")"
  uv venv -q --clear --python 3.12 "$d"
  VIRTUAL_ENV="$(cd "$d" && pwd)" uv pip install -q "$@"
  echo "$*" > "$d/packages.txt"
}
q="${QWEN_DIR:-.cache/qwen}"; v="${VOICES_DIR:-.cache/voices}"
for program in "$(sed -nE 's/^VOICE = "([a-z]+):.*/\1/p' tools/voice.py)" "$@"; do
  case "$program" in
    natural | qwen | calm)
      packages "$q/venv" torch==2.16.0 torchaudio==2.11.1 transformers==4.57.3 qwen-tts==0.1.1
      model Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice "$q/Qwen3-TTS-12Hz-1.7B-CustomVoice" ;;
    vox)
      packages "$v/c" torch==2.16.0 torchaudio==2.11.1 transformers==5.27.1 voxcpm==2.0.3 zyphra-textnorm==0.4.3 soundfile
      model openbmb/VoxCPM2 "$v/voxcpm2" ;;
    phonon | supertonic)
      packages "$v/a" ptts==0.10.2 supertonic==1.3.1 soundfile numpy
      if [ "$program" = supertonic ]; then model Supertone/supertonic-3 "$v/supertonic"
      else
        model gradium/phonon-31m-en "$v/phonon/model"
        pv=https://huggingface.co/gradium/phonon-voices/resolve/main
        [ -s "$v/phonon/voices.jsonl" ] || curl -sSL --fail --retry 6 --retry-all-errors --retry-delay 10 -o "$v/phonon/voices.jsonl" "$pv/voices.jsonl"
        mkdir -p "$v/phonon/voices"
        # only the voices that tools/natural.py names
        for f in $(python3 -c "import json,re,sys; want=set(re.findall(r'\"phonon:([^\"]+)\"', open('tools/natural.py').read())); print(*[d['filename'] for d in map(json.loads, open(sys.argv[1])) if d['name'] in want], sep='\n')" "$v/phonon/voices.jsonl"); do
          [ -s "$v/phonon/$f" ] || curl -sSL --fail --retry 6 --retry-all-errors --retry-delay 10 -o "$v/phonon/$f" "$pv/$f"
        done
      fi ;;
    "") ;;
    *) echo "setup.sh: no voice program called \"$program\" (vox, natural, phonon, supertonic)"; exit 1 ;;
  esac
done
echo "setup done"
