#!/bin/bash
# The film as WebM. Two passes, with a ceiling a slow line can follow; key frames at the chapters, so that a jump lands at once.
set -euo pipefail
sound="${1:-foley.wav}"
chapters=$(node --input-type=module -e "import { chapters } from '../../src/ui/riftFilm.js'; console.log(chapters.slice(1).map(([at]) => at).join())")
picture=(-framerate 24 -i 'frames/%04d.jpg')
video=(-vf 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p' -color_primaries bt709 -color_trc bt709 -colorspace bt709
  -c:v libvpx-vp9 -threads 6 -row-mt 1 -tile-columns 2 -deadline good -crf 32 -b:v 5M -maxrate 8M -bufsize 16M -g 48 -force_key_frames "$chapters")
ffmpeg -loglevel error -y "${picture[@]}" "${video[@]}" -cpu-used 4 -pass 1 -an -f null -
ffmpeg -loglevel error -y "${picture[@]}" -i "$sound" "${video[@]}" -cpu-used 2 -pass 2 -c:a libopus -b:a 144k rift.webm
rm -f ffmpeg2pass-*.log
ffprobe -v error -of csv=p=0 -show_entries format=duration,size rift.webm
node --input-type=module -e "import { packageFilm } from './media.mjs'; packageFilm('rift.webm')"
