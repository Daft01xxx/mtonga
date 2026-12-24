'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const Store = require('../store.js'), Feed = require('../feed.js');
test('лента: только показанные, новые первыми, не больше 20, фото — готовый адрес', async () => {
  const store = Store.open(':memory:'), add = (t, at, shown = 1, photo = '') => store.run('INSERT INTO posts (title, text, photo, shown, at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', t, 'текст', photo, shown, at, at), get = async () => (await Feed.create({ store }).routes['GET /api/events']({})).events;
  assert.deepEqual(await get(), []); add('раньше', 100, 1, 'a1.webp'); add('позже', 200, 1, '/api/media/b2.webp'); add('скрыт', 300, 0); add('позже, но второй', 200);
  const e = await get(); assert.deepEqual(e.map((x) => x.title), ['позже, но второй', 'позже', 'раньше']); assert.deepEqual(e.map((x) => x.photo), ['', '/api/media/b2.webp', '/api/media/a1.webp']); assert.deepEqual(Object.keys(e[0]), ['id', 'title', 'text', 'title_en', 'text_en', 'photo', 'at']);
  for (let i = 0; i < 30; i++) add(`n${i}`, 1000 + i); assert.equal((await get()).length, 20); assert.equal((await get())[0].title, 'n29'); store.close();
});
