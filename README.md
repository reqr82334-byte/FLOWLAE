# FLOWLAE

Адаптивная витрина Telegram Mini App и API для заказов товаров из Китая.

## Mini App
- Каталог в `miniapp/`, Telegram WebApp, корзина, избранное, оформление заявки.
- Mini App URL: https://reqr82334-byte.github.io/FLOWLAE/miniapp/
- GitHub Pages: https://reqr82334-byte.github.io/FLOWLAE/

## Backend + Telegram webhook
Backend FastAPI и Telegram-бот работают в одном Render Web Service, чтобы использовать бесплатный web-instance вместо платного Background Worker. Бот получает Telegram updates через webhook `/telegram/webhook`.

### Render Blueprint
1. В Render выберите New → Blueprint и подключите этот репозиторий.
2. Blueprint создаёт один Web Service на Free plan.
3. Заполните секретные Environment Variables:
   - `BOT_TOKEN` — токен от BotFather
   - `ADMIN_API_KEY` — длинный случайный ключ для админ API
   - `WEBHOOK_SECRET` — случайная строка для защиты webhook
4. `ADMIN_TELEGRAM_ID` и `MINIAPP_URL` заданы в Blueprint.
5. После деплоя проверьте `/health`, затем отправьте боту `/start`.

## Важно о бесплатном Render
Free Web Service может засыпать после периода без входящих запросов и запускаться с задержкой при следующем запросе. Telegram webhook может разбудить сервис, но первая доставка после сна может задержаться. Бесплатная файловая система временная: SQLite-файл и заказанные данные могут потеряться при рестарте, деплое или засыпании. Для реального магазина подключите внешнюю постоянную PostgreSQL базу и протестируйте webhook перед публикацией клиентам.

## Telegram commands
- `/start` — открыть Mini App
- `/orders` — последние заявки (только администратор)

## Backend API
FastAPI + SQLAlchemy. Локальный запуск:
```bash
cd backend
python -m venv .venv
# activate the environment
pip install -r requirements.txt
uvicorn app.main:app --reload
```
API docs: `/docs`; health: `/health`.

## Order statuses
`awaiting_payment → paid → purchased → at_warehouse → shipped → delivered`

## Security
Не добавляйте токены, API-ключи, пароли, платежные данные и персональные данные в репозиторий. Используйте Render Environment Variables. Не отправляйте токен Telegram в переписку.
