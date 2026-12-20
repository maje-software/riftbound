#!/bin/bash
set -euo pipefail
out="${1:-The-Rift.mp4}"
sound="${2:-foley.wav}"
ffmpeg -hide_banner -loglevel error -y -framerate 24 -start_number 0 -i 'frames/%04d.jpg' -i "$sound" -vf 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p' -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:v libx264 -preset fast -threads 6 -crf 16.5 -movflags +faststart -af 'volume=2.4dB' -c:a aac -b:a 224k "$out"
ffprobe -v error -of csv=p=0 -show_entries format=duration,size "$out"
