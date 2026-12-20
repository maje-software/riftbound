#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
names=(tilehall inn guild bough wineshop watch archway solgate tooth crystal cart lockbox unsealed beacon)
blender -b -t 4 -P stone.py -- 515 16 "${names[@]}"
bash pack.sh
