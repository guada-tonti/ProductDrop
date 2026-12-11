#!/bin/sh
# macOS delivery encoding; WAV masters stay outside public. Does not overwrite assets.
set -eu
source_dir=${1:-artwork/arcade-audio-v1}
output_dir=${2:-public/games/kampus-arcade-v1}
for game_id in cruiser orbit volt rebel cyber; do
  if [ -e "$output_dir/$game_id/music.m4a" ]; then
    echo "Refusing to overwrite $output_dir/$game_id/music.m4a" >&2
    exit 1
  fi
  /usr/bin/afconvert -f m4af -d aac -b 64000 "$source_dir/$game_id.wav" "$output_dir/$game_id/music.m4a"
done
# Rhythm audio remains uncompressed PCM to retain its exact zero-based beat reference.
if [ ! -e "$output_dir/groove/music.wav" ]; then cp "$source_dir/groove.wav" "$output_dir/groove/music.wav"; fi
