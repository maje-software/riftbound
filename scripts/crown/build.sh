#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
blender -b -t 2 -P quay.py -- 460 14 span lantern
for model in span lantern;do
 convert "$model.png" -strip -quality 91 "../../public/assets/crown-$model.webp"
 rm -f -- "$model.png" "$model.json"
done
