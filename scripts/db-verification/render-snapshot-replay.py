"""Build the optional silent film from a passing DatabaseFixturesTest console log.

Authoring only. Requires Python with Pillow, ffmpeg and two installed fonts.
Usage: python3 render-snapshot-replay.py LOG REGULAR_FONT BOLD_FONT OUTPUT.mp4
"""
from pathlib import Path
import re
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont

log, regular, bold, output = sys.argv[1:]
rows = dict(re.findall(r"Isolation (RC|RR)/commit · first=(\d+ pending=\d+ second=\d+ fresh=\d+)", Path(log).read_text()))
assert rows == {"RC": "12 pending=12 second=7 fresh=7", "RR": "12 pending=12 second=12 fresh=7"}
values = {mode: re.findall(r"\d+", row) for mode, row in rows.items()}
scenes = [
    ("The reader opens a snapshot", "First SELECT reads committed inventory."),
    ("The writer updates 12 to 7", "Its transaction is still open. Try predicting the next read."),
    ("The writer commits", "Run SELECT again inside the original reader transaction."),
    ("The reader starts a new transaction", "Both fresh reads can now see the committed 7."),
]
fonts = {size: ImageFont.truetype(bold if size >= 24 else regular, size) for size in (18, 20, 26, 34, 40)}
fps = 15
width, height = 840, 420
encoder = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pixel_format", "rgb24",
    "-video_size", f"{width}x{height}", "-framerate", str(fps), "-i", "-", "-an", "-c:v", "libx264",
    "-pix_fmt", "yuv420p", "-crf", "22", "-movflags", "+faststart", output], stdin=subprocess.PIPE)
for chapter, (heading, detail) in enumerate(scenes):
    for step in range(4 * fps):
        img = Image.new("RGB", (width, height), "#f4f3e9")
        pen = ImageDraw.Draw(img)
        pen.text((30, 14), "PostgreSQL 17   /   Two independent connections per run", fill="#32574c", font=fonts[20])
        pen.text((30, 44), heading, fill="#172f29", font=fonts[34])
        pen.text((30, 96), detail, fill="#344b40", font=fonts[20])
        centers = [336, 469, 602, 735]
        for x, title in zip(centers, ["First", "Pending", "Committed", "Fresh"]):
            pen.text((x, 150), title, anchor="mm", fill="#38574d", font=fonts[18])
        for idx, (mode, label) in enumerate([("RC","Read committed"), ("RR","Repeatable read")]):
            y = 197 + 54 * idx
            pen.text((30,y),label,anchor="lm",font=fonts[26],fill="#172f29")
            pen.line((centers[0],y,centers[-1],y),fill="#acbcb2",width=3)
            for k in range(chapter+1):
                x=centers[k]
                pen.rounded_rectangle((x-34,y-24,x+34,y+24),radius=10,fill=("#165543" if k==chapter else "#d5e0d5"))
                pen.text((x,y),values[mode][k],anchor="mm",font=fonts[26],fill="white" if k==chapter else "#27463b")
        # Leave the lower third free for captions and native playback controls.
        pen.rectangle((0,height-5,width*(chapter+step/(4*fps))/4,height),fill="#36725c")
        encoder.stdin.write(img.tobytes())
encoder.stdin.close()
if encoder.wait():
    raise SystemExit("ffmpeg did not finish encoding")
