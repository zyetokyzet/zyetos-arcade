"""Encode CDP screenshots into a timestamped, continuous MP4. Requires OpenCV."""
import json
import os
import subprocess
import sys
from pathlib import Path
import cv2

folder = Path(sys.argv[1] if len(sys.argv) > 1 else 'playthrough-complete')
manifest = json.loads((folder / 'frames.json').read_text())
frames = sorted(manifest['frames'], key=lambda f: f['n'])
if not frames:
    raise RuntimeError('No captured frames')
if os.environ.get('FFMPEG_PATH'):
    listing = folder / 'frames.ffconcat'
    lines = ['ffconcat version 1.0']
    for i, frame in enumerate(frames):
        lines.append(f"file 'frame-{frame['n']:06d}.jpg'")
        duration = max(0.04, frames[i + 1]['t'] - frame['t']) if i + 1 < len(frames) else 2.0
        lines.append(f'duration {duration:.4f}')
    lines.append(f"file 'frame-{frames[-1]['n']:06d}.jpg'")
    listing.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    subprocess.run([os.environ['FFMPEG_PATH'], '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0',
                    '-i', str(listing), '-vf', 'fps=12,scale=trunc(iw/2)*2:trunc(ih/2)*2',
                    '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-pix_fmt', 'yuv420p',
                    '-movflags', '+faststart', str(folder / 'crownfront-full-playthrough.mp4')], check=True)
    print('Encoded H.264 MP4')
    sys.exit(0)
fps = 12
first = cv2.imread(str(folder / f"frame-{frames[0]['n']:06d}.jpg"))
height, width = first.shape[:2]
output = cv2.VideoWriter(str(folder / 'crownfront-full-playthrough.mp4'), cv2.VideoWriter_fourcc(*'mp4v'), fps, (width, height))
if not output.isOpened():
    raise RuntimeError('Could not open MP4 encoder')
start = frames[0]['t']
count = 0
previous = first
for entry in frames:
    target = max(count, round((entry['t'] - start) * fps))
    while count < target:
        output.write(previous)
        count += 1
    image = cv2.imread(str(folder / f"frame-{entry['n']:06d}.jpg"))
    if image is not None and image.shape[:2] == (height, width):
        previous = image
for _ in range(fps * 2):
    output.write(previous)
    count += 1
output.release()
print(f'Encoded {count / fps:.1f}s at {width}x{height}, {fps} fps')
