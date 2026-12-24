'use strict';
const crypto = require('node:crypto');
const { Address, Cell, contractAddress, loadStateInit } = require('@ton/core');
const { signVerify } = require('@ton/crypto');
const { WalletContractV3R1, WalletContractV3R2, WalletContractV4, WalletContractV5R1 } = require('@ton/ton');

const sha = (b) => crypto.createHash('sha256').update(b).digest();
const tokenHash = (t) => sha(`mt:${t}`).toString('hex');
const newToken = () => crypto.randomBytes(24).toString('base64url');
const okToken = (t) => typeof t === 'string' && /^[A-Za-z0-9_-]{32}$/.test(t);

function telegramUser(init, botToken, now) {
  if (!botToken || typeof init !== 'string' || init.length > 4096) return null;
  const q = new URLSearchParams(init), hash = q.get('hash'); if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return null;
  q.delete('hash');
  const str = [...q.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const key = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const want = crypto.createHmac('sha256', key).update(str).digest();
  if (!crypto.timingSafeEqual(want, Buffer.from(hash, 'hex'))) return null;
  const at = Number(q.get('auth_date')); if (!(at > now - 86400 && at < now + 300)) return null;
  try { const u = JSON.parse(q.get('user')); return Number.isSafeInteger(u.id) ? u.id : null; } catch (_) { return null; }
}

const PUB = [
  [WalletContractV3R1, (s) => s.skip(64)], [WalletContractV3R2, (s) => s.skip(64)], [WalletContractV4, (s) => s.skip(64)], [WalletContractV5R1, (s) => s.skip(65)],
].map(([W, skip]) => [W.create({ workchain: 0, publicKey: Buffer.alloc(32) }).init.code.hash().toString('hex'), skip]);
function keyOf(stateInit, address) {
  try {
    const si = loadStateInit(Cell.fromBase64(stateInit).beginParse());
    if (!si.code || !si.data || !contractAddress(address.workChain, si).equals(address)) return null;
    const w = PUB.find(([h]) => h === si.code.hash().toString('hex')); if (!w) return null;
    const s = si.data.beginParse(); w[1](s); return s.loadBuffer(32);
  } catch (_) { return null; }
}
function proofHash({ address, domain, timestamp, payload }) {
  const wc = Buffer.alloc(4); wc.writeInt32BE(address.workChain); const d = Buffer.from(domain, 'utf8'), dl = Buffer.alloc(4); dl.writeUInt32LE(d.length); const ts = Buffer.alloc(8); ts.writeBigUInt64LE(BigInt(timestamp));
  const msg = Buffer.concat([Buffer.from('ton-proof-item-v2/'), wc, address.hash, dl, d, ts, Buffer.from(payload)]);
  return sha(Buffer.concat([Buffer.from([0xff, 0xff]), Buffer.from('ton-connect'), sha(msg)]));
}
function walletOf(p, { domain, now, nonceOk }) {
  try {
    if (String(p.network) !== '-239') return null;
    const address = Address.parse(String(p.address)), pr = p.proof;
    if (pr.domain.value !== domain || Number(pr.domain.lengthBytes) !== Buffer.byteLength(domain)) return null;
    const ts = Number(pr.timestamp); if (!(ts > now - 900 && ts < now + 300)) return null;
    if (!nonceOk(pr.payload)) return null;
    const key = keyOf(String(pr.state_init || p.stateInit || ''), address); if (!key) return null;
    return signVerify(proofHash({ address, domain, timestamp: ts, payload: pr.payload }), Buffer.from(pr.signature, 'base64'), key) ? address.toRawString() : null;
  } catch (_) { return null; }
}
const nice = (raw) => Address.parse(raw).toString({ urlSafe: true, bounceable: false });
module.exports = { nice, tokenHash, newToken, okToken, telegramUser, walletOf, keyOf, proofHash };
