#!/usr/bin/env bash
#
# Export the engine documentation as two PDFs:
#   Explain_Clinical_Guide_<sha>.pdf                    docs/CLINICAL_GUIDE.md
#   Explain_Engine_Technical_Documentation_<sha>.pdf     docs/README.md + every page it links,
#                                                        in the README's order
#
# Usage:
#   scripts/docs_pdf/export_docs_pdf.sh [--docs | --out <dir>] [--only clinical|technical]
#
#   --docs  update the committed copies, docs/Explain_Clinical_Guide.pdf and
#           docs/Explain_Engine_Technical_Documentation.pdf (fixed names, so links to them stay
#           valid; the engine version is printed inside). Commit them with the doc change.
#   --out   output directory (default: docs-pdf/ in the repository root, gitignored)
#   --only  build one of the two
#
# Needs pandoc, python3 and Google Chrome (or Chromium; set CHROME to its binary). The Mermaid
# diagrams are rendered by mermaid.js from cdn.jsdelivr.net, so the export needs network access.
# Links between pages become jumps inside the PDF; links to other files point to GitHub.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
HERE="$ROOT/scripts/docs_pdf"
DOCS="$ROOT/docs"
OUT="$ROOT/docs-pdf"
ONLY=""
SUFFIX=1
while [ $# -gt 0 ]; do
  case "$1" in
    --docs) OUT="$ROOT/docs"; SUFFIX=0; shift ;;
    --out) OUT="${2:?--out needs a directory}"; shift 2 ;;
    --only) ONLY="${2:?--only needs clinical or technical}"; shift 2 ;;
    -h|--help) sed -n '2,21p' "$0"; exit 0 ;;
    *) echo "export_docs_pdf: unknown argument $1" >&2; exit 1 ;;
  esac
done
case "$ONLY" in ""|clinical|technical) ;; *) echo "export_docs_pdf: --only clinical|technical" >&2; exit 1 ;; esac

if [ -z "${CHROME:-}" ]; then
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
           "$(command -v google-chrome || true)" "$(command -v chromium || true)" "$(command -v chromium-browser || true)"; do
    [ -n "$c" ] && [ -x "$c" ] && { CHROME="$c"; break; }
  done
fi
[ -n "${CHROME:-}" ] || { echo "export_docs_pdf: Chrome not found; set CHROME" >&2; exit 1; }
command -v pandoc >/dev/null || { echo "export_docs_pdf: pandoc not found" >&2; exit 1; }

SHA="$(git -C "$ROOT" rev-parse --short HEAD)"
DATE="$(git -C "$ROOT" log -1 --format=%ad --date=short)"
TAG=""; [ "$SUFFIX" = 1 ] && TAG="_$SHA"
mkdir -p "$OUT"; OUT="$(cd "$OUT" && pwd)"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
FROM="gfm+attributes-tex_math_dollars-tex_math_gfm"

to_pdf() { # <html> <pdf>
  "$CHROME" --headless=new --disable-gpu --no-pdf-header-footer --virtual-time-budget=20000 \
    --run-all-compositor-stages-before-draw --print-to-pdf="$2" "file://$1" >/dev/null 2>&1
  [ -s "$2" ] || { echo "export_docs_pdf: Chrome wrote no $2" >&2; exit 1; }
  echo "  $2"
}

if [ "$ONLY" != "technical" ]; then
  python3 "$HERE/merge_docs.py" "$DOCS" "$TMP/clinical.md" CLINICAL_GUIDE.md
  pandoc "$TMP/clinical.md" -f "$FROM" -t html5 -s -H "$HERE/head.html" \
    --metadata title="Explain: a clinical guide to the model" -o "$TMP/clinical.html"
  to_pdf "$TMP/clinical.html" "$OUT/Explain_Clinical_Guide$TAG.pdf"
fi

if [ "$ONLY" != "clinical" ]; then
  FILES=(README.md)
  while IFS= read -r f; do FILES+=("$f"); done < <(
    grep -o '](\./[A-Za-z_0-9]*\.md' "$DOCS/README.md" | sed 's/](\.\///' | awk '!s[$0]++' | grep -v '^CLINICAL_GUIDE.md$')
  python3 "$HERE/merge_docs.py" "$DOCS" "$TMP/tech_body.md" "${FILES[@]}"
  # the cover goes in before the body so it precedes pandoc's table of contents
  {
    echo '<div class="cover">'
    echo '<h1>Explain Engine — Technical Documentation</h1>'
    echo '<p>The per-model reference for students and developers: architecture, every model class and helper, the scenario format, testing, and the patient reference sets.</p>'
    echo "<p>Engine version $SHA ($DATE). Source: github.com/explain-labs/explain-engine, docs/.</p>"
    echo '</div>'
  } > "$TMP/cover.html"
  pandoc "$TMP/tech_body.md" -f "$FROM" -t html5 -s --toc --toc-depth=1 -H "$HERE/head.html" -B "$TMP/cover.html" \
    --metadata title="Explain Engine — Technical Documentation" -o "$TMP/tech.html"
  to_pdf "$TMP/tech.html" "$OUT/Explain_Engine_Technical_Documentation$TAG.pdf"
  ndocs=$(ls "$DOCS"/*.md | wc -l | tr -d ' ')
  # every doc except the clinical guide should be in the technical PDF
  [ "${#FILES[@]}" -eq $((ndocs - 1)) ] || echo "  note: ${#FILES[@]} of $((ndocs - 1)) docs are linked from docs/README.md; the rest are not in the PDF"
fi
