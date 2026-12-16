import html
import re
import sys
from pathlib import Path

ROW = re.compile(r'TaiRule\(\.(\w+),\s*(\d+),\s*"([^"]*)",\s*"([^"]*)"\)')


def read_rules(scorer: Path):
    rules = ROW.findall(scorer.read_text(encoding="utf-8"))
    if not rules:
        sys.exit(f"no TaiRule rows found in {scorer}")
    return [(int(tai), name, note) for _, tai, name, note in rules]


def render(rules):
    groups: dict[int, list] = {}
    for tai, name, note in rules:
        groups.setdefault(tai, []).append((name, note))
    out = []
    for tai in sorted(groups):
        out.append(f'<section class="rule-group">\n  <h3><b>{tai}</b> 台</h3>\n  <dl>')
        for name, note in groups[tai]:
            out.append(f"    <div><dt>{html.escape(name)}</dt><dd>{html.escape(note)}</dd></div>")
        out.append("  </dl>\n</section>")
    return "\n".join(out)


def squash(text: str):
    return re.sub(r"\s+", "", text)


def check(rules, page: Path):
    text = page.read_text(encoding="utf-8")
    found = []
    for group in re.findall(r'<section class="rule-group">(.*?)</section>', text, re.S):
        heading = re.search(r"<h3><b>(\d+)</b>", group)
        if heading is None:
            sys.exit("rule group without a heading")
        tai = int(heading.group(1))
        for name, note in re.findall(r"<dt>(.*?)</dt>\s*<dd>(.*?)</dd>", group, re.S):
            found.append((tai, squash(html.unescape(name)), squash(html.unescape(note))))
    rules = [(tai, squash(name), squash(note)) for tai, name, note in rules]
    want = sorted(rules)
    have = sorted(found)
    if want != have:
        for row in sorted(set(want) ^ set(have)):
            print("differs:", row, file=sys.stderr)
        sys.exit(1)
    print(f"{len(want)} rules match")


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 1:
        print(render(read_rules(Path(args[0]))))
    elif len(args) == 3 and args[1] == "--check":
        check(read_rules(Path(args[0])), Path(args[2]))
    else:
        sys.exit("usage: rules-from-app.py <Scorer.swift> [--check <index.html>]")
