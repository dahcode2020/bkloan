"""Render the approved AI-generated still as a seamless 12-second camera-move MP4.

Requires ffmpeg (libx264). Set FFMPEG_BIN if it is not on PATH.
No generative video model or simulated movement of people is involved.
"""
import os
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parent.parent
subprocess.run([
    os.environ.get('FFMPEG_BIN', 'ffmpeg'), '-y', '-loop', '1',
    '-i', str(root / 'public/media/financing-workspace.jpg'),
    '-vf', "scale=2560:1440:force_original_aspect_ratio=increase,crop=2560:1440,zoompan=z='1.03+0.035*(1-cos(2*PI*on/360))':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=1600x900:fps=30,format=yuv420p",
    '-t', '12', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '23',
    '-movflags', '+faststart', '-map_metadata', '-1',
    str(root / 'public/media/financing-workspace.mp4'),
], check=True)
