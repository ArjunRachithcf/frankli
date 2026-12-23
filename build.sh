#!/bin/sh
# Joins the parts in src/ into one page, index.html, and runs the tests. Needs Python 3 and Node 18 or newer.
set -e
cd "$(dirname "$0")/src"
python3 gen.py
cat head.html data.js cantons.js engine.js ui1.js cert.js ui2.js i18n.js ui3.js > ../index.html
cd ..
node test/test.mjs
