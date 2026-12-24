#!/bin/sh
# One picture of every shot (three frames each, a row per shot) from preview/.
cd "$(dirname "$0")/preview" || exit 1
rm -f sheet.jpg
i=0; for f in S??_*.jpg; do cp "$f" "$(printf 'n_%03d.jpg' $i)"; i=$((i+1)); done
ffmpeg -v error -y -framerate 1 -i n_%03d.jpg -vf "scale=480:-1,tile=6x6:padding=4:color=white" -frames:v 1 sheet.jpg
rm -f n_*.jpg
