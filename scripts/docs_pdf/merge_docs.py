#!/usr/bin/env python3
"""Merge engine docs into one Markdown file with unique heading ids and internal links.

Called by scripts/docs_pdf/export_docs_pdf.sh.
usage: merge_docs.py <docs_dir> <out.md> <file1.md> [file2.md ...]
Each file's headings get explicit ids "<File>--<github-slug>" (the H1 gets "<File>"),
and links ./X.md#a / ./X.md / #a are rewritten to those ids when X is in the set;
links to other repository files become GitHub URLs.
"""
import re, sys, os

docs, out, files = sys.argv[1], sys.argv[2], sys.argv[3:]
names = {os.path.splitext(f)[0] for f in files}

def slug(h):
    h = re.sub(r"<[^>]+>", "", h).strip().lower()
    h = re.sub(r"[^\w\- ]", "", h, flags=re.UNICODE)
    return h.replace(" ", "-")

def fid(name):
    return re.sub(r"[^A-Za-z0-9_-]", "_", name)

chunks = []
for f in files:
    name = os.path.splitext(f)[0]
    text = open(os.path.join(docs, f), encoding="utf8").read()
    lines, infence, seen, first = [], False, {}, True
    for line in text.split("\n"):
        if re.match(r"^\s*(```|~~~)", line):
            infence = not infence
        if not infence:
            m = re.match(r"^(#{1,6}) (.*?)\s*$", line)
            if m:
                s = slug(m.group(2))
                n = seen.get(s, 0); seen[s] = n + 1
                if n: s = f"{s}-{n}"
                hid = fid(name) if first else f"{fid(name)}--{s}"
                line = f"{m.group(1)} {m.group(2)} {{#{hid}}}"
                first = False

            def rl(mm):
                target = mm.group(2)
                if re.match(r"^[a-z]+:", target):
                    return mm.group(0)
                path, _, frag = target.partition("#")
                if path == "":
                    return f"{mm.group(1)}(#{fid(name)}--{frag})"
                base = os.path.basename(path)
                stem = os.path.splitext(base)[0]
                if base.endswith(".md") and stem in names:
                    return f"{mm.group(1)}(#{fid(stem)}--{frag})" if frag else f"{mm.group(1)}(#{fid(stem)})"
                if base.endswith((".md", ".pdf")) or path.startswith("../"):
                    url = "https://github.com/explain-labs/explain-engine/blob/main/" + os.path.normpath(os.path.join("docs", path))
                    return f"{mm.group(1)}({url}{'#' + frag if frag else ''})"
                return mm.group(0)
            line = re.sub(r"(\]\s?)\(([^)\s]+)\)", rl, line)
        lines.append(line)
    chunks.append("\n".join(lines))

# page break between documents
open(out, "w", encoding="utf8").write('\n\n<div class="pb"></div>\n\n'.join(chunks))
