#!/bin/bash
set -euo pipefail
sound="${1:-foley.wav}"
ffmpeg -loglevel error -y -framerate 24 -i 'frames/%04d.jpg' -i "$sound" -vf 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p' -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:v libvpx-vp9 -threads 6 -row-mt 1 -tile-columns 2 -deadline good -cpu-used 4 -crf 30 -g 48 -b:v 0 -af 'volume=2.4dB' -c:a libopus -b:a 144k -force_key_frames 5,9,14,19.75,25.75,32,36.5,42.125,47 rift.webm
ffprobe -v error -of csv=p=0 -show_entries format=duration,size rift.webm
node --input-type=module -e "import { packageFilm } from './media.mjs'; packageFilm('rift.webm')"
