const fs = require('node:fs'), { spawnSync } = require('node:child_process'), Pass = require('../server/pass.js');
const [id, file] = process.argv.slice(2); if (!/^\d{5,16}$/.test(id || '') || !file || !process.env.DEPLOY_HOST) { console.error('нужны DEPLOY_HOST, Telegram ID и файл'); process.exit(1); }
(async () => {
  const p = Pass.fresh(), rec = JSON.stringify(await Pass.make(p, Math.floor(Date.now() / 1000)));
  const put = `const {DatabaseSync}=require("node:sqlite");let t="";process.stdin.on("data",x=>t+=x).on("end",()=>{JSON.parse(t);const d=new DatabaseSync("/var/lib/mtonga/mtonga.db");d.exec("PRAGMA busy_timeout=4000");d.prepare("INSERT INTO kv (k,v) VALUES (?,?) ON CONFLICT (k) DO UPDATE SET v=excluded.v").run("pass.${id}",t);d.close();console.log("записан")})`;
  const r = spawnSync('ssh', [process.env.DEPLOY_HOST, `runuser -u mtonga -- node --disable-warning=ExperimentalWarning -e '${put}'`], { input: rec, encoding: 'utf8' });
  if (r.status !== 0 || !/записан/.test(r.stdout)) { console.error('не записан:', (r.stderr || '').slice(0, 300)); process.exit(1); }
  fs.writeFileSync(file, `Вход в управление MTONGA\n\nСтраница: https://mtonga.tonclub.club/admin\nПароль:   ${p}\n\nСменить пароль: раздел «Доступ» → «Ваш пароль».\n`, { mode: 0o600 }); fs.chmodSync(file, 0o600); console.log('пароль записан в файл, на сервере только хеш');
})();
