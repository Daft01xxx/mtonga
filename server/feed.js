'use strict';
function create({ store }) {
  const photo = (p) => (!p ? '' : /[/:]/.test(p) ? p : `/api/media/${p}`);
  return { routes: { 'GET /api/events': async () => ({ events: store.all('SELECT id, title, text, title_en, text_en, photo, at FROM posts WHERE shown = 1 ORDER BY at DESC, id DESC LIMIT 20').map((e) => ({ ...e, photo: photo(e.photo) })) }) } };
}
module.exports = { create };
