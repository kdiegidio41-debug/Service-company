#!/usr/bin/env python3
"""Keep backlog-links.md in step with the videos: new hosted file and today's captions.

  python3 tools/links.py 007-pond=55e3bf71-9778-492a-8563-514f04e2dc50 [more id=media_id ...]

The captions come from videos/<id>/script.json. A video that isn't in the file yet is added at the end.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3KdoTole5GsaqhwmdtNYMLhVuSG'
page = ROOT / 'backlog-links.md'
text = page.read_text(encoding='utf8')
for arg in sys.argv[1:]:
    vid, media = arg.split('=')
    d = json.loads((ROOT / 'videos' / vid / 'script.json').read_text(encoding='utf8'))
    old = re.search(rf'^## {re.escape(vid)}:.*?(?=^## |\Z)', text, re.S | re.M)
    ticks = old and re.search(r'^- Posted.*$', old.group(0), re.M)
    ticks = ticks.group(0) if ticks else '- Posted on TikTok: [ ]   Posted on Instagram: [ ]'
    block = (f"## {vid}: {d['title']}\n\n- Video: {BASE}/{media}.mp4\n- Caption: `{d['caption']}`\n{ticks}\n"
             f"- Instagram caption: `{d['captionIG']}`\n\n")
    text = text[:old.start()] + block + text[old.end():] if old else text.rstrip() + '\n\n' + block
    print('updated' if old else 'added', vid, media[:8])
page.write_text(text.rstrip() + '\n', encoding='utf8')
