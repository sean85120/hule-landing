import io
import pathlib

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

root = pathlib.Path(__file__).resolve().parent.parent
public = root / "public"

font_data = io.BytesIO()
face = TTFont(public / "fonts" / "serif.woff2")
face.flavor = None
face.save(font_data)


def serif(size):
    return ImageFont.truetype(io.BytesIO(font_data.getvalue()), size)


W, H = 1200, 630
BG, TEXT, MUTED, CREAM, EDGE, CINNABAR, GREEN = (
    "#dce8dc",
    "#1c1915",
    "#3f5548",
    "#fbf5e4",
    "#b98a3e",
    "#a8322a",
    "#123a2b",
)

img = Image.new("RGB", (W, H), BG)
draw = ImageDraw.Draw(img)

for i, (char, color) in enumerate((("胡", GREEN), ("了", CINNABAR))):
    x, y, w, h = 80 + i * 150, 92, 130, 170
    draw.rounded_rectangle((x, y + 12, x + w, y + h + 12), 22, fill=EDGE)
    draw.rounded_rectangle((x, y, x + w, y + h), 22, fill=CREAM)
    draw.text((x + w / 2, y + h / 2), char, font=serif(86), fill=color, anchor="mm")

draw.text((80, 330), "一台一台算給你看", font=serif(68), fill=TEXT)
draw.text((80, 430), "台灣十六張麻將計台", font=serif(38), fill=MUTED)

shot = Image.open(public / "screens" / "result-light.jpg").convert("RGB")
height = 540
shot = shot.resize((round(shot.width * height / shot.height), height), Image.LANCZOS)
mask = Image.new("L", shot.size, 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, *shot.size), 40, fill=255)
left = 800
draw.rounded_rectangle(
    (left - 3, 42, left + shot.width + 3, 42 + height + 6), 43, outline="#9bb5a3", width=3
)
img.paste(shot, (left, 45), mask)

img.save(public / "og.png", optimize=True)
print(img.size, (public / "og.png").stat().st_size, "bytes")
