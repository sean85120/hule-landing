import pathlib
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = pathlib.Path(__file__).resolve().parent.parent
wanted = {chr(c) for c in range(0x20, 0x7F)}
for page in (root / "dist").rglob("*.html"):
    wanted |= {c for c in page.read_text(encoding="utf-8") if not c.isspace()}

font = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": 900}, updateFontNames=True)
options = subset.Options()
options.name_IDs = ["*"]
options.flavor = "woff2"
subsetter = subset.Subsetter(options)
subsetter.populate(text="".join(sorted(wanted)))
subsetter.subset(font)
font.flavor = "woff2"

fonts = root / "public" / "fonts"
font.save(fonts / "serif.woff2")
covered = "".join(sorted(c for c in wanted if ord(c) in font.getBestCmap()))
(fonts / "chars.txt").write_text(covered, encoding="utf-8")
print(len(covered), "characters,", (fonts / "serif.woff2").stat().st_size, "bytes")
print("not in the font:", sorted(wanted - set(covered)))
