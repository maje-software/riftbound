#!/bin/bash
# Regenerate the orthographic Gothic props. Blender 4.3.2, Python 3, ImageMagick.
set -euo pipefail
cd "$(dirname "$0")"
blender -t 4 -b -P make.py -- 945 18 gate tower arcade
blender -t 4 -b -P make.py -- 872 24 king
blender -t 4 -b -P make.py -- 734 19 lamp graves
bash pack.sh
