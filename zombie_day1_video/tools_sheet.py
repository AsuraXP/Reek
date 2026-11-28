#!/usr/bin/env python3
"""Contact sheet for QC: reads a list of PNGs and tiles scaled copies into JPGs.

    python3 tools_sheet.py out/sheet_01.jpg 12 file1.png file2.png ...
Writes 2x3 per page with a small frame-id label burned in the corner (QC aid only;
these are never part of the final video).
"""
import os, sys
from PIL import Image, ImageDraw

def main():
    out = sys.argv[1]
    per = int(sys.argv[2])
    files = sys.argv[3:]
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    cols, rows = 3, (per + 2) // 3
    tw, th = 640, 360
    pad = 8
    sheet = Image.new("RGB", (cols * tw + pad * (cols + 1), rows * (th + 22) + pad * (rows + 1)), (24, 24, 26))
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(files[:per]):
        im = Image.open(f).convert("RGB").resize((tw, th), Image.LANCZOS)
        c, r = i % cols, i // cols
        x = pad + c * (tw + pad)
        y = pad + r * (th + 22 + pad)
        sheet.paste(im, (x, y))
        d.text((x + 4, y + th + 4), os.path.basename(f), fill=(210, 210, 210))
    sheet.save(out, quality=88)
    print(out, f"{min(len(files), per)} frames")

if __name__ == "__main__":
    main()
