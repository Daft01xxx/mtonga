'use strict';
const { DatabaseSync } = require('node:sqlite');

function open(file) {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
  db.exec(`
  CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY, wallet TEXT, wallet_at INTEGER, tg_id INTEGER, tg_name TEXT, tg_user TEXT, tg_at INTEGER, tg_app INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL, seen_at INTEGER NOT NULL) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS sessions_seen ON sessions (seen_at);
  CREATE INDEX IF NOT EXISTS sessions_wallet ON sessions (wallet);

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, state TEXT NOT NULL,
    session TEXT NOT NULL, wallet TEXT, tg_id INTEGER, idem TEXT NOT NULL,
    color TEXT, qty INTEGER NOT NULL DEFAULT 0, country TEXT, address TEXT, name TEXT, phone TEXT,
    member INTEGER NOT NULL DEFAULT 0, stitch TEXT, plastic TEXT, design TEXT, card INTEGER,
    rub_caps INTEGER NOT NULL DEFAULT 0, rub_ship INTEGER NOT NULL DEFAULT 0, discount INTEGER NOT NULL DEFAULT 0, rub_total INTEGER NOT NULL DEFAULT 0, rate REAL,
    nano INTEGER NOT NULL, pay_to TEXT NOT NULL, until INTEGER NOT NULL,
    tx TEXT UNIQUE, paid_nano INTEGER, payer TEXT, paid_at INTEGER, revealed_at INTEGER,
    tracking TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL,
    UNIQUE (session, idem));
  CREATE INDEX IF NOT EXISTS orders_state ON orders (state, until);
  CREATE INDEX IF NOT EXISTS orders_wallet ON orders (wallet, id);
  CREATE INDEX IF NOT EXISTS orders_session ON orders (session, id);

  CREATE TABLE IF NOT EXISTS numbers (n INTEGER PRIMARY KEY CHECK (n BETWEEN 1 AND 555), order_id INTEGER NOT NULL REFERENCES orders(id), at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS numbers_order ON numbers (order_id);
  CREATE TABLE IF NOT EXISTS taken (n INTEGER PRIMARY KEY CHECK (n BETWEEN 1 AND 555), at INTEGER NOT NULL, admin INTEGER);

  CREATE TABLE IF NOT EXISTS payments (
    tx TEXT PRIMARY KEY, order_id INTEGER REFERENCES orders(id), nano INTEGER NOT NULL, sender TEXT, memo TEXT, how TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY, wallet TEXT NOT NULL UNIQUE, nick TEXT NOT NULL DEFAULT '', base TEXT NOT NULL, gem TEXT NOT NULL,
    fusion INTEGER, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS owned (card INTEGER NOT NULL REFERENCES cards(id), design TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (card, design)) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS invites (hash TEXT PRIMARY KEY, card INTEGER NOT NULL REFERENCES cards(id), until INTEGER NOT NULL, used INTEGER, at INTEGER NOT NULL) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS fusions (id INTEGER PRIMARY KEY AUTOINCREMENT, card_a INTEGER NOT NULL REFERENCES cards(id), card_b INTEGER NOT NULL REFERENCES cards(id), base TEXT NOT NULL, gem TEXT NOT NULL, at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS fusions_a ON fusions (card_a);
  CREATE INDEX IF NOT EXISTS fusions_b ON fusions (card_b);

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, text TEXT NOT NULL, title_en TEXT NOT NULL DEFAULT '', text_en TEXT NOT NULL DEFAULT '',
    photo TEXT NOT NULL DEFAULT '', shown INTEGER NOT NULL DEFAULT 1, at INTEGER NOT NULL, updated_at INTEGER NOT NULL);

  CREATE TABLE IF NOT EXISTS threads (tg_id INTEGER PRIMARY KEY, name TEXT NOT NULL, user TEXT, state TEXT NOT NULL, updated_at INTEGER NOT NULL, ack_at INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, tg_id INTEGER NOT NULL REFERENCES threads(tg_id), side TEXT NOT NULL, text TEXT NOT NULL, admin INTEGER, at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS messages_thread ON messages (tg_id, id);

  CREATE TABLE IF NOT EXISTS confirms (
    hash TEXT PRIMARY KEY, kind TEXT NOT NULL, session TEXT NOT NULL, tg_id INTEGER, data TEXT NOT NULL DEFAULT '{}', num INTEGER NOT NULL,
    state TEXT NOT NULL, until INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID;

  CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, tg_id INTEGER NOT NULL, html TEXT NOT NULL, buttons TEXT, boss INTEGER NOT NULL DEFAULT 0, tries INTEGER NOT NULL DEFAULT 0, next_at INTEGER NOT NULL, at INTEGER NOT NULL);

  CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, tg_id INTEGER, what TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}');
  `);
  for (const [t, c, type] of [['orders', 'hold', 'INTEGER NOT NULL DEFAULT 1'], ['orders', 'ip', 'TEXT'], ['payments', 'dest', 'TEXT'], ['payments', 'returned_at', 'INTEGER'], ['cards', 'face', 'TEXT'], ['cards', 'face_id', 'TEXT'], ['cards', 'face_tg', 'INTEGER'], ['cards', 'face_at', 'INTEGER'], ['cards', 'tg', 'INTEGER']]) if (!db.prepare(`PRAGMA table_info(${t})`).all().some((x) => x.name === c)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${type}`);
  db.exec('CREATE INDEX IF NOT EXISTS orders_payer ON orders (payer); CREATE INDEX IF NOT EXISTS orders_ip ON orders (ip, id); CREATE INDEX IF NOT EXISTS payments_order ON payments (order_id); CREATE INDEX IF NOT EXISTS payments_how ON payments (how, at);');
  let depth = 0;
  function tx(fn) {
    if (depth) return fn();
    db.exec('BEGIN IMMEDIATE'); depth = 1;
    try { const r = fn(); if (r && typeof r.then === 'function') throw new Error('внутри tx нельзя ждать'); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { depth = 0; }
  }
  const cache = new Map(), q = (sql) => { let s = cache.get(sql); if (!s) cache.set(sql, s = db.prepare(sql)); return s; };
  return { db, tx, one: (sql, ...a) => q(sql).get(...a), all: (sql, ...a) => q(sql).all(...a), run: (sql, ...a) => q(sql).run(...a), close: () => db.close() };
}
module.exports = { open };
