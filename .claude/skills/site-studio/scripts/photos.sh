#!/bin/bash
# Реальные бесплатные видео/фото с Mixkit, только со свободной лицензией.
#   photos.sh search camera restaurant ...     → список роликов, которые можно брать для бизнеса
#   photos.sh get <имя-ролика-ID> <папка>       → ID.mp4 и три кадра ID-1..3.jpg
set -u
UA="Mozilla/5.0"; B=https://mixkit.co/free-stock-video
free(){ curl -sL -m 30 -A "$UA" "$B/$1/" | grep -q 'data-license="videoFree"\|Stock Video Free License'; }
case "${1:-}" in
search) shift
  for k in "$@"; do curl -sL -m 30 -A "$UA" "$B/$k/" | grep -oE 'free-stock-video/[a-z0-9-]+-[0-9]+/' | cut -d/ -f2 | awk '!s[$0]++' | head -30; done | sort -u |
  B=$B UA=$UA xargs -P 12 -I{} bash -c 'curl -sL -m 30 -A "$UA" "$B/{}/" | grep -q "data-license=\"videoFree\"\|Stock Video Free License" && echo {}' || true ;;
get) s=$2; d=$3; id=${s##*-}; mkdir -p "$d"
  free "$s" || { echo "СТОП: у $s ограниченная лицензия, для сайта бизнеса нельзя"; exit 1; }
  for r in 1080 720; do curl -sfL -m 90 -A "$UA" -o "$d/$id.mp4" "https://assets.mixkit.co/videos/$id/$id-$r.mp4" && break; done
  [ -s "$d/$id.mp4" ] || { echo "не скачалось: $s"; exit 1; }
  D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$d/$id.mp4")
  for k in 1 2 3; do ffmpeg -v error -y -ss "$(awk "BEGIN{print $D*$k/4}")" -i "$d/$id.mp4" -frames:v 1 -vf scale=1200:-2 -q:v 4 "$d/$id-$k.jpg" </dev/null; done
  echo "готово: $d/$id.mp4 и 3 кадра" ;;
*) sed -n 2,5p "$0"; exit 1;;
esac
