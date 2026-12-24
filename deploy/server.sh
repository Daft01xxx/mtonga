#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../server"
N=node
HOST=${DEPLOY_HOST:?"укажите DEPLOY_HOST, например root@example.com"}
$N --disable-warning=ExperimentalWarning --test test/*.test.js > /tmp/mtonga-tests.txt 2>&1 || { grep -E "not ok|✖|# fail" /tmp/mtonga-tests.txt | head -20; echo "проверки не прошли, не выкладываю"; exit 1; }
grep -E "^# (pass|fail)" /tmp/mtonga-tests.txt || true
ssh "$HOST" "id mtonga >/dev/null 2>&1 || useradd --system --home /var/lib/mtonga --shell /usr/sbin/nologin mtonga; install -d -o mtonga -g mtonga -m 700 /var/lib/mtonga; install -d -m 700 /etc/mtonga; [ -e /etc/mtonga/bot.token ] || install -m 600 /dev/null /etc/mtonga/bot.token; mkdir -p /opt/mtonga"
COPYFILE_DISABLE=1 tar --no-xattrs --exclude=./data --exclude=./test --exclude=.DS_Store --exclude=./dev.js -czf - . | ssh "$HOST" "set -e; d=/opt/mtonga/server; mkdir -p \$d.new; tar -xzf - -C \$d.new; cd \$d.new; npm ls --omit=dev --depth=0 >/dev/null || { echo 'не хватает библиотек'; exit 1; }; [ -d \$d.old ] && mv \$d.old /opt/mtonga/prev-\$(date +%s); [ -d \$d ] && mv \$d \$d.old; mv \$d.new \$d; chown -R root:root \$d; chmod -R a+rX \$d"
scp -q ../deploy/mtonga.service "$HOST":/etc/systemd/system/mtonga.service
ssh "$HOST" "systemctl daemon-reload; systemctl enable -q mtonga; systemctl restart mtonga; sleep 3; systemctl is-active mtonga; journalctl -u mtonga -n 8 --no-pager -o cat; curl -s -m 5 http://127.0.0.1:8150/api/site | head -c 300"
