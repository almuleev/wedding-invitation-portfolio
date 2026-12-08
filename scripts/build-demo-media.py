"""Mix an authorised opening recording with the credited CC BY music.

Usage: python scripts/build-demo-media.py --opening recording.wav --music canon.mp3
Requires ffmpeg. Input recordings are provided separately; no server access is used.
"""
import argparse
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--opening', type=Path, required=True)
parser.add_argument('--music', type=Path, required=True)
args = parser.parse_args()
audio = Path(__file__).resolve().parents[1] / 'public/audio'
subprocess.run([
    'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
    '-i', str(args.opening), '-map_metadata', '-1', '-c:a', 'pcm_s16le',
    str(audio / 'letter-open.wav'),
], check=True)
subprocess.run([
    'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y',
    '-i', str(audio / 'letter-open.wav'), '-i', str(args.music),
    '-filter_complex',
    '[0:a]aresample=44100,aformat=channel_layouts=stereo,'
    'acompressor=threshold=0.1:ratio=3:attack=5:release=60:makeup=2,'
    'alimiter=limit=0.95:level=false,volume=0.7,apad=whole_dur=2.8,'
    'atrim=end=2.8,asetpts=PTS-STARTPTS[letter];'
    '[1:a]aresample=44100,aformat=channel_layouts=stereo,'
    'volume=0.35,afade=t=in:d=1.8,areverse,afade=t=in:d=2,areverse,'
    'asetpts=PTS-STARTPTS[music];[letter][music]concat=n=2:v=0:a=1[out]',
    '-map', '[out]', '-map_metadata', '-1', '-c:a', 'libmp3lame',
    '-b:a', '128k', '-ar', '44100', str(audio / 'invitation-demo.mp3'),
], check=True)
print('Built opening cue + licensed music; music starts at 2.8 seconds.')
