#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
N=node
HOST=${DEPLOY_HOST:?"укажите DEPLOY_HOST, например root@example.com"}
npm run build
PAGES=""; for p in $($N -p "Object.keys(require('./build.js').PAGES).join(' ')"); do [ -f "$p.html" ] && PAGES="$PAGES $p"; done
HTML=""; JS=""; for p in $PAGES; do HTML="$HTML $p.html"; JS="$JS app-$p.js"; [ -f "tab-$p.js" ] && JS="$JS tab-$p.js"; done
LIST="$HTML $JS style.css caps.js cap.glb fonts img"; for x in card3d.js vendor tonconnect-manifest.json; do [ -e "$x" ] && LIST="$LIST $x"; done
V=$(cat style.css $JS caps.js card3d.js cap.glb img/*.webp img/*.svg | md5 -q | cut -c1-8)
T=$(mktemp -d); cp -R $LIST "$T/"
for p in $PAGES; do
  sed -i '' -E "s/\?v=[a-z0-9]*/?v=$V/g" "$T/$p.html"
  sed -i '' -E "s/\?v=(dev|[0-9]+)([\"'\`])/?v=$V\2/g" "$T/app-$p.js"
done
I=$(cat img/*.webp img/*.svg | md5 -q | cut -c1-8)
for f in $HTML $JS style.css; do sed -i '' -E "s#(img/[^\"'\`) ]+\.(webp|svg))#\1?i=$I#g" "$T/$f"; done
COPYFILE_DISABLE=1 tar --no-xattrs -C "$T" --exclude='.DS_Store' -czf - . | ssh "$HOST" "set -e; d=/var/www/apps/mtonga; mkdir -p \$d.new; tar -xzf - -C \$d.new; [ -d \$d ] && mv \$d \$d.was-$V-\$(date +%H%M); mv \$d.new \$d; chmod -R a+rX \$d; du -sh \$d"
for p in $PAGES; do a=$p; [ $p = index ] && a=""; curl -s -o /dev/null -w "https://mtonga.tonclub.club/$a %{http_code}\n" "https://mtonga.tonclub.club/$a?v=$V"; done
echo "версия $V"
