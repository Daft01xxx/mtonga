# MTONGA

Сайт мем-токена MTONGA в сети TON, магазин кепок и Telegram-бот @mtongalbot. Работает на https://mtonga.tonkit.io.

На сайте цена и график токена, план Дурова по шагам, два кошелька сборов, кепки и карта держателя. Заказ оплачивается переводом в GRAM. Когда сервер видит перевод в сети, он выдаёт покупателю номер кепки. Заказами управляют на странице `/admin`.

## Что где лежит

- `src` — страницы и стили. Каждый блок сайта лежит в `src/blocks` тремя файлами: разметка, стили, код.
- `src/caps` и `src/card3d` — объёмные кепки, флаг и карты.
- `server` — заказы, оплата, вход через кошелёк и Telegram, админка, бот. База SQLite.
- `server/test` — проверки сервера.
- `deploy` — выкладка на сервер, настройки nginx и службы.
- `img`, `fonts`, `cap.glb` — картинки, шрифты и модель кепки.

## Запуск

Нужен Node.js 22.13 или новее.

```bash
npm install
npm --prefix server install
npm run build
```

Сервер в пробном режиме, без бота и настоящих денег:

```bash
MT_DEV=1 MT_PORT=8151 MT_ADMINS=1 MT_URL=http://127.0.0.1:8490 npm run server
```

Сайт откроется на http://127.0.0.1:8490:

```bash
npm run dev
```

Проверки:

```bash
npm test
```

## Настройки сервера

| Переменная | Что это |
| --- | --- |
| `MT_URL` | адрес сайта |
| `MT_PORT` | порт сервера |
| `MT_DATA` | папка с базой |
| `MT_ADMINS` | Telegram ID администраторов через запятую |
| `MT_BOT_TOKEN_FILE` | файл с ключом бота |
| `MT_BOT_HOOK` | `1`, если бот отвечает с этого сервера |

Ключ бота лежит только на сервере, в файле с правами 600. В репозитории ключей и паролей нет. Кошелёк для оплаты, цена и приём заказов меняются в админке, после установки приём закрыт.

## Выкладка

Скрипты рассчитаны на macOS, на сервере нужны systemd и nginx.

1. На сервере создайте файл `/etc/mtonga/env` с правами 600 и строкой `MT_ADMINS=` с Telegram ID администраторов через запятую.
2. Положите `deploy/mtonga-api.conf` в `/etc/nginx/snippets/`, а `deploy/nginx.conf` к остальным сайтам nginx. Домен в нём замените на свой.
3. Выложите сервер, впишите ключ бота в `/etc/mtonga/bot.token` и выложите сайт:

```bash
DEPLOY_HOST=root@example.com bash deploy/server.sh
DEPLOY_HOST=root@example.com bash deploy/site.sh
```

Пароль администратора создаёт отдельный скрипт. На сервер уходит только хеш, сам пароль пишется в указанный файл:

```bash
DEPLOY_HOST=root@example.com node deploy/pass.js 123456789 ~/mtonga-password.txt
```

## Чужое в проекте

Шрифты Onest и Caveat (OFL), значки Phosphor (MIT), TON Connect UI (Apache 2.0), three.js (MIT).
