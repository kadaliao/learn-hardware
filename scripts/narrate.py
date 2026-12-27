"""把 src/video 里的旁白生成语音，每部影片合成一个 MP3，并写出每一段的起止时间。
用法：python3 scripts/narrate.py            生成全部（只重做改过的句子）
      python3 scripts/narrate.py --only pwm  只做一部，多部用逗号隔开
需要：bun、ffmpeg、TTS_SCRIPT 指向 tts.py（默认用 magpie 里的 tts skill）"""
import hashlib, json, os, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / '.cache/narration'; CACHE.mkdir(parents=True, exist_ok=True)
OUT = ROOT / 'public/audio'; OUT.mkdir(parents=True, exist_ok=True)
TTS = os.environ.get('TTS_SCRIPT', str(Path.home() / '.config/magpie/library/skills/tts/scripts/tts.py'))
VOICE, STYLE = 'Sulafat', 'warm, curious science narrator, clear standard Mandarin, relaxed medium pace'
LEAD, GAP, TAIL = 1.0, 0.65, 1.2  # 封面停 1 秒；段间留白；片尾

js = "import {FILMS} from './src/video/films'; console.log(JSON.stringify(Object.values(FILMS).map(f=>({id:f.id,beats:f.beats.map(b=>b.say)}))))"
films = json.loads(subprocess.run(['bun', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
if '--only' in sys.argv: films = [f for f in films if f['id'] in sys.argv[sys.argv.index('--only') + 1].split(',')]

def path(t): return CACHE / (hashlib.sha1(f'{VOICE}|{STYLE}|{t}'.encode()).hexdigest()[:16] + '.wav')
def say(t):
    p = path(t)
    if p.exists(): return None
    raw = p.with_suffix('.raw.wav')
    for _ in range(3):
        r = subprocess.run([sys.executable, TTS, t, '-o', str(raw), '--voice', VOICE, '--style', STYLE], capture_output=True, text=True)
        if r.returncode == 0 and raw.exists(): break
    else: return f'{t[:16]}… 失败：{r.stderr[-300:]}'
    trim = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.04'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'{trim},areverse,{trim},areverse,loudnorm=I=-17:TP=-2:LRA=9', '-ar', '24000', '-ac', '1', p], check=True)
    raw.unlink()

lines = [t for f in films for t in f['beats']]
if '--limit' in sys.argv: lines = lines[:int(sys.argv[sys.argv.index('--limit') + 1])]
with ThreadPoolExecutor(6) as ex: bad = [e for e in ex.map(say, lines) if e]
if bad: print('\n'.join(bad)); sys.exit(1)
if '--limit' in sys.argv: print([str(path(t)) for t in lines]); sys.exit()

tf = ROOT / 'src/video/timing.json'; timing = json.loads(tf.read_text()) if tf.exists() else {}
for f in films:
    pcm, at, t = bytearray(int(LEAD * 24000) * 2), [], LEAD
    for i, s in enumerate(f['beats']):
        with wave.open(str(path(s))) as w: d = w.readframes(w.getnframes())
        at.append(round(len(pcm) / 48000, 3)); pcm += d + bytes(int((TAIL if i == len(f['beats']) - 1 else GAP) * 24000) * 2)
    tmp = CACHE / f"{f['id']}.wav"
    with wave.open(str(tmp), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(bytes(pcm))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-c:a', 'libmp3lame', '-b:a', '64k', OUT / f"{f['id']}.mp3"], check=True); tmp.unlink()
    timing[f['id']] = {'at': at, 'end': round(len(pcm) / 48000, 3)}
tf.write_text(json.dumps(timing, indent=0) + '\n')
print({k: v['end'] for k, v in timing.items()}, 'total', round(sum(v['end'] for v in timing.values()) / 60, 1), 'min')
