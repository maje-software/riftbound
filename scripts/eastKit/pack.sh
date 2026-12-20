#!/bin/bash
set -eu
cd "$(dirname "$0")"
python3 - <<'PY'
from pathlib import Path
import json
all={name:json.loads(Path(name+'.json').read_text()) for name in ('gate','tower','arcade','king','graves','lamp')}
Path("positions.json").write_text(json.dumps(all,indent=2)+'\n')
PY
montage gate.png tower.png king.png lamp.png graves.png arcade.png -geometry 340x348+7+7 -tile 3x2 -background '#414853' -quality 95 preview.jpg
