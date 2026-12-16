"""Rebuild local SunDrive audio banks with Python 3, NumPy, SciPy and ffmpeg.

    python3 tools/audio-build.py <input-dir>

Keep a local copy of each input as <input-dir>/<source ID>.mp3 (the suffix is
ignored by ffmpeg). See tools/audio-sources.json for original URLs and hashes.
The game neither fetches from upstream sound hosts nor runs this tool.
"""
from pathlib import Path
import hashlib, html, json, subprocess, sys, struct
import zipfile
import numpy as np
from scipy import signal, ndimage

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "dist/audio"
SOURCE = Path(sys.argv[1])
SOURCES = json.loads((ROOT / 'tools/audio-sources.json').read_text())
LICENSE = 'https://creativecommons.org/publicdomain/zero/1.0/'

def region(path, sr, start, stop, member=None):
    payload = zipfile.ZipFile(path).read(member) if member else None
    result = subprocess.check_output([
        'ffmpeg', '-nostdin','-loglevel','error','-threads','1','-i','pipe:0' if payload else str(path),
        '-ss', str(start), '-t',str(stop-start), '-ac','1','-ar',str(sr),
        '-f','f32le','-'],input=payload)
    y = np.frombuffer(result, dtype='<f4').astype(float)
    if len(y) < (stop-start-.04)*sr:
        raise ValueError(f'Short source {path} {len(y)/sr:.3f} / {stop-start:.3f}')
    return y

def stabilize(y, pitch):
    # Engine tones recorded from the runway already contain Doppler shift.
    # Flatten the observed fan tone using its cumulative phase as the time
    # coordinate, so each pass in the game gets exactly one pitch sweep.
    if not pitch:
        return y
    t = np.arange(len(y))
    f = np.interp(t, np.linspace(0, len(y)-1, len(pitch)), pitch)
    phase = np.cumsum(f)
    sample = np.interp(np.linspace(phase[0],phase[-1],len(y)), phase, t)
    return ndimage.map_coordinates(y, [sample], order=3, mode='reflect')

def condition(y, sr, join, hp, lp, motor):
    # Cut DC and rumble first. Preserve the low partials of piston engines.
    y = signal.sosfilt(signal.butter(3,hp,'highpass',fs=sr,output='sos'), y)
    if lp:
        y = signal.sosfilt(signal.butter(3,lp,'lowpass',fs=sr,output='sos'),y)
    if join and motor:
        # A sustained throttle shouldn't pump at the loop's repeat rate.
        # Compress only very slow level changes so firing pulses survive.
        length = round(sr*.152)
        power = signal.fftconvolve(y*y,signal.windows.hann(length)/(.5*length),mode='same')
        scale = np.clip(np.mean(power)/(1e-9+power),.32,3.2)
        y *= scale**.36
    if join:
        # Find the best overlap at the target duration ±25 ms. Correlate the
        # actual recording, including imperfect cylinders and rotor harmonics.
        n = min(len(y)//4,round(sr*join))
        margin = min(len(y)//6,round(sr*.05))
        tail = y[-n-margin:]
        corr = signal.correlate(tail,y[:n],mode='valid')
        e = np.cumsum(np.r_[0.,tail*tail])
        power = e[n:]-e[:-n]
        score = 2*corr/(power + y[:n] @ y[:n]+1e-12)
        end = len(y)-n-margin+score.argmax()
        t = np.linspace(0,1,n)
        a = t*t*(3-2*t)
        mix = y[:n]*a + y[end:end+n]*(1-a)
        norm = 1-2*a*(1-a)*(1-np.clip(score.max(),0,1))
        y = np.r_[y[n:end],mix/np.sqrt(norm)]
    else:
        n = min(len(y)//8,round(.003*sr))
        y[:n] *= np.linspace(0,1,n)
        n = min(len(y)//5,round(.056*sr))
        y[-n:] *= np.linspace(1,0,n)
    # Soft saturation prevents isolated transients from setting the whole
    # loop level. Transient samples are normalized to a peak ceiling instead.
    rms = np.sqrt(np.mean(y*y))
    y = np.tanh(y*(.18/rms if join else 1.5/np.max(np.abs(y))))
    # Log-companded mono PCM. Exact loop length, no browser codec priming.
    data = np.rint(np.sign(y)*np.log1p(np.abs(y)*255)*(127/np.log(256)))
    return (data+128).astype('u1').tobytes()

TARGET.mkdir(parents=True,exist_ok=True)
banks = {}
rows = []
for key, sample in SOURCES.items():
    path=SOURCE/(key+'.mp3')
    if hashlib.sha256(path.read_bytes()).hexdigest() != sample["sha256"]:
        raise ValueError(f'Input checksum mismatch for {path}')
    if sample['license'] != LICENSE:
        raise ValueError(f'Check rights for {path}')
    names = []
    for bank,name,a,b,join,hp,lp,sr in sample['clips']:
        member = sample.get('members',{}).get(name,sample.get('member'))
        raw = region(path,sr,a,b,member)
        motor = bank in ('super','eight','six','compact','diesel','prop','jet')
        pitch = sample.get('pitchTrackHz', {}).get(name)
        cooked = condition(stabilize(raw, pitch),sr,join,hp,lp,motor)
        clips,blob = banks.setdefault(bank,([],bytearray()))
        if any(c[0]==name for c in clips):
            raise ValueError(name)
        clips.append([name,sr,len(cooked)])
        blob.extend(cooked)
        names.append(bank+'/'+name)
    rows.append((sample['page'],sample['name'],sample['author'],', '.join(names)))
for bank,(clips,blob) in banks.items():
    manifest = json.dumps(clips,separators=(',',':')).encode('ascii')
    (TARGET / (bank+'.sfx')).write_bytes(b'SFX1'+struct.pack('<H',len(manifest))+manifest+blob)
    print(bank,len(clips),len(blob))
title = f'{len(rows)} sound sources'
note = 'Field recordings and sound design samples are layered with synthesis. Related cars and aircraft share material. The 737 MAX draws on earlier 737 recordings and the DC-10 draws on an MD-11. The game uses excerpts mixed to mono, filtered, normalized, looped where applicable and encoded as logarithmic PCM.'
credits = ['<details><summary>Audio credits · '+title+'</summary>',
    f'<p>{note} All sources under <a href="{LICENSE}" rel="noopener" target="_blank">CC0 1.0</a>.</p>']
docs = ['# Sundrive audio', '', note, '',
    f'All {title} are [CC0 1.0]({LICENSE}). The table identifies authors and the upstream pages. See [the production manifest](../tools/audio-sources.json) for checksums, source files, in/out points and processing. Freesound excerpts come from their MP3 versions. The game serves only local files.', '',
    '## Playback', '',
    'Driving input or the sound button unlocks Web Audio. The mixer stores one engine gain for each vehicle and aircraft plus shared channel settings. **Synth only** stops the sampled layers and clears their decoded buffers. The web build loads local banks on demand and keeps at most seven decoded, with a second cap of 8.8 MB for retained decoded sample data. The standalone HTML embeds the same banks. Each SFX1 packet holds an ASCII cue directory followed by mono log-companded PCM at 12, 16 or 22.05 kHz.', '',
    'The firing model handles engine order and crank speed. Recorded RPM regions crossfade with load and revs. Cold and warm starts share starter recordings with different gain and pitch. Fuel exhaustion triggers combustion shutdown. Electric and hybrid drive tones follow the axle. Gearbox, pops, ABS, hydraulics and warnings use synthesized sound design, sometimes layered with recorded transients. Auxiliary power follows the battery of a grounded jet. Recordings are shared within aircraft and engine families. Recorded airliner fan tones with measurable pitch sweeps have Doppler correction applied offline according to the frequency anchors in the manifest. Individual airframes vary the mix of cabin, intake, rotor and exhaust based on throttle, speed, camera and distance. The DC-10-10 uses a McDonnell Douglas MD-11 field recording as a trijet reference. The 737 MAX uses earlier 737 recordings along with synthesis.', '',
    '## Verification', '',
    'Run `node tests/sound-banks.js` and `node tests/motors.js --garage --recorded` with `node-web-audio-api` available. Run `node tests/sound-drive.js --recover` with `linkedom`, `@napi-rs/canvas` and `web-audio-engine` to verify on-demand loading, mute, per-vehicle recall and the layer switch against the built web game. Supply a standalone HTML path as an additional argument to exercise embedded playback.', '',
    '## Source list', '',
    '| Author | Source | Bank and cue |','| --- | --- | --- |']
for page,name,author,cues in sorted(rows,key=lambda x:x[2].lower()):
    docs.append(f'| {author} | [{name}]({page}) | {cues} |')
    credits.append(f'<p>{html.escape(author)} · <a href="{html.escape(page)}" target="_blank" rel="noopener">{html.escape(name)}</a></p>')
credits.append('</details>')
(ROOT / 'src/audio-credits.html').write_text('\n'.join(credits)+'\n')
(ROOT / 'docs').mkdir(exist_ok=True)
(ROOT / 'docs/Sound.md').write_text('\n'.join(docs)+'\n')

