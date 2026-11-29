import json
import os
from pathlib import Path

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .database import Base, engine, SessionLocal
from .config import settings
from .routers import products, orders
from .models import Product, Order
from aiogram import Bot, Dispatcher
from aiogram.filters import Command
from aiogram.types import Message, Update, ReplyKeyboardMarkup, KeyboardButton, WebAppInfo, InlineKeyboardMarkup, InlineKeyboardButton

Base.metadata.create_all(bind=engine)

def seed_catalog():
    db = SessionLocal()
    try:
        if db.query(Product).count() == 0:
            seed_path = Path(__file__).resolve().parents[1] / "catalog_seed.json"
            if seed_path.exists():
                for item in json.loads(seed_path.read_text(encoding="utf-8")):
                    db.add(Product(**item))
                db.commit()
    finally:
        db.close()

seed_catalog()
app = FastAPI(title="FLOWLAE API", version="0.2.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=False, allow_methods=["GET","POST","PATCH","DELETE"], allow_headers=["Content-Type","X-Admin-Key"])
app.include_router(products.router, prefix="/api/products", tags=["products"])
app.include_router(orders.router, prefix="/api/orders", tags=["orders"])

@app.post("/api/public-request")
async def public_request(request: Request):
    data = await request.json()
    name = str(data.get("name", "")).strip()[:180]
    contact = str(data.get("contact", "")).strip()[:180]
    address = str(data.get("address", "")).strip()[:500]
    note = str(data.get("note", "")).strip()[:2000]
    height = str(data.get("height", "")).strip()[:20]
    weight = str(data.get("weight", "")).strip()[:20]
    insole = str(data.get("insole", "")).strip()[:20]
    cart = data.get("cart", [])
    if not name or not contact:
        raise HTTPException(400, "Укажите имя и контакт")
    if not isinstance(cart, list) or not cart:
        product = str(data.get("product", "Заявка FLOWLAE")).strip()[:300]
        cart = [{"title": product, "size": "", "quantity": 1, "price": 0}]
    cart = [x for x in cart[:20] if isinstance(x, dict)]
    if not cart:
        raise HTTPException(400, "Корзина пуста")
    total = 0
    lines = ["🛍 <b>НОВАЯ ЗАЯВКА FLOWLAE</b>", f"👤 <b>Имя:</b> {name}", f"📞 <b>Контакт:</b> {contact}"]
    if address:
        lines.append(f"📦 <b>Адрес доставки:</b> {address}")
    if height or weight:
        lines.append(f"📏 <b>Рост:</b> {height if height else '—'} см · <b>Вес:</b> {weight if weight else '—'} кг")
    if insole:
        lines.append(f"👟 <b>Длина стельки:</b> {insole} см")
    lines += ["", "<b>Состав заказа:</b>"]
    db = SessionLocal()
    saved_ids = []
    try:
        for item in cart:
            title = str(item.get("title", "Товар"))[:300]
            variant = str(item.get("size", ""))[:100]
            quantity = max(1, min(100, int(item.get("quantity", 1) or 1)))
            price = max(0, int(float(item.get("price", 0) or 0)))
            subtotal = price * quantity
            total += subtotal
            row = Order(customer_name=name, contact=contact, address=address, product_name=title, variant=variant, quantity=quantity, comment=note, total_rub=subtotal)
            db.add(row)
            db.flush()
            saved_ids.append(row.id)
            lines.append(f"• <b>{title}</b> · Размер: {variant or '—'} · {quantity} шт. × {price} ₽ = <b>{subtotal} ₽</b>")
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
    lines += ["", f"💰 <b>Итого: {total} ₽</b>"]
    if note:
        lines.append(f"💬 <b>Комментарий:</b> {note}")
    lines.append("🧾 <b>Записи в системе:</b> " + ", ".join(f"#{i}" for i in saved_ids))
    if bot and ADMIN_ID:
        try:
            await bot.send_message(ADMIN_ID, "\n".join(lines), parse_mode="HTML")
        except Exception as exc:
            print("Public order Telegram notify failed:", repr(exc))
    return {"ok": True, "order_id": saved_ids[0], "order_ids": saved_ids, "total": total}

BOT_TOKEN = os.getenv("BOT_TOKEN", "")
ADMIN_ID = int(os.getenv("ADMIN_TELEGRAM_ID", "0") or "0")
WEBHOOK_SECRET = os.getenv("WEBHOOK_SECRET", "")
MINIAPP_URL = os.getenv("MINIAPP_URL", "https://reqr82334-byte.github.io/FLOWLAE/miniapp/")
dp = Dispatcher()
bot = Bot(BOT_TOKEN) if BOT_TOKEN else None

def is_admin(message: Message):
    return bool(ADMIN_ID and message.from_user and message.from_user.id == ADMIN_ID)

@dp.message(Command("start"))
async def start(message: Message):
    kb = ReplyKeyboardMarkup(keyboard=[[KeyboardButton(text="🛍 Открыть FLOWLAE", web_app=WebAppInfo(url=MINIAPP_URL))]], resize_keyboard=True, is_persistent=True)
    inline_kb = InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text="🛍 Открыть магазин", web_app=WebAppInfo(url=MINIAPP_URL))]])
    welcome = "FLOWLAE — магазин\n/orders — последние заказы\n/products — товары\n/status ID | статус — обновить статус\nОткрой магазин кнопкой ниже." if is_admin(message) else "Добро пожаловать в FLOWLAE! Выбирай товары в каталоге и отправляй заявку."
    await message.answer(welcome, reply_markup=inline_kb)
    await message.answer("Кнопка магазина закреплена в меню ниже 👇", reply_markup=kb)

@dp.message(Command("orders"))
async def admin_orders(message: Message):
    if not is_admin(message):
        return
    db = SessionLocal()
    try:
        rows = db.query(Order).order_by(Order.created_at.desc()).limit(15).all()
        parts = []
        for o in rows:
            parts.append(f"#{o.id} {o.customer_name} · {o.contact}\n{o.product_name} · {o.total_rub} ₽ · {o.status}")
        await message.answer("\n\n".join(parts) or "Заказов пока нет.")
    finally:
        db.close()

@dp.message(Command("products"))
async def admin_products(message: Message):
    if not is_admin(message):
        return
    db = SessionLocal()
    try:
        rows = db.query(Product).filter(Product.is_active == True).order_by(Product.id.desc()).limit(40).all()
        await message.answer("\n".join(f"#{p.id} {p.name} · {p.price_rub} ₽" for p in rows) or "Активных товаров нет.")
    finally:
        db.close()

@dp.message(Command("status"))
async def admin_status(message: Message):
    if not is_admin(message):
        return
    try:
        parts = [x.strip() for x in message.text.partition(" ")[2].split("|", 1)]
        if len(parts) != 2 or not parts[0].isdigit():
            await message.answer("Формат: /status ID | awaiting_payment/paid/purchased/at_warehouse/shipped/delivered")
            return
        allowed = {"awaiting_payment", "paid", "purchased", "at_warehouse", "shipped", "delivered"}
        if parts[1] not in allowed:
            await message.answer("Неизвестный статус.")
            return
        db = SessionLocal()
        try:
            order = db.get(Order, int(parts[0]))
            if not order:
                await message.answer("Заказ не найден.")
                return
            order.status = parts[1]
            db.commit()
            await message.answer(f"Заказ #{order.id}: статус изменён на {order.status}")
        finally:
            db.close()
    except Exception as exc:
        await message.answer(f"Ошибка: {exc}")

@dp.message(lambda m: m.web_app_data is not None)
async def webapp_data(message: Message):
    try:
        payload = json.loads(message.web_app_data.data)
        if payload.get("type") != "order_request":
            return
        cart = payload.get("cart", [])
        total = sum(int(item.get("price", 0) or 0) * max(1, int(item.get("quantity", 1) or 1)) for item in cart if isinstance(item, dict))
        user = message.from_user
        lines = ["🛍 Новая заявка FLOWLAE", f"Имя: {payload.get('name', '—')}", f"Контакт: {payload.get('contact', '—')}", f"Telegram: @{user.username}" if user.username else f"Telegram ID: {user.id}"]
        if payload.get("address"):
            lines.append(f"Адрес доставки: {payload.get('address')}")
        if payload.get("height") or payload.get("weight"):
            lines.append(f"Рост: {payload.get('height', '—')} см · Вес: {payload.get('weight', '—')} кг")
        if payload.get("insole"):
            lines.append(f"Длина стельки: {payload.get('insole', '—')} см")
        if payload.get("note"):
            lines.append(f"Комментарий: {payload.get('note', '—')}")
        lines.append(f"Итого: {total} ₽")
        db = SessionLocal()
        saved_ids = []
        try:
            for item in cart[:20]:
                if not isinstance(item, dict):
                    continue
                qty = max(1, int(item.get("quantity", 1) or 1))
                price = max(0, int(item.get("price", 0) or 0))
                row = Order(customer_name=str(payload.get("name", "Покупатель"))[:180], contact=str(payload.get("contact", "—"))[:180], address=str(payload.get("address", "")), product_name=str(item.get("title", "Товар"))[:300], variant=str(item.get("size", ""))[:300], quantity=qty, comment=str(payload.get("note", "")), total_rub=price * qty)
                db.add(row)
                db.flush()
                saved_ids.append(row.id)
                size = row.variant or "—"
                lines.append(f"• {row.product_name} / {size} × {qty} — {price * qty} ₽")
            db.commit()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()
        if saved_ids:
            lines.append("Сохранено в заказах: " + ", ".join("#" + str(i) for i in saved_ids))
        if ADMIN_ID and bot:
            try:
                await bot.send_message(ADMIN_ID, "\n".join(lines))
            except Exception as notify_exc:
                print("FLOWLAE admin notification failed:", repr(notify_exc))
        await message.answer("Заявка отправлена! Менеджер FLOWLAE свяжется с вами.")
    except Exception as exc:
        print("Mini App order error:", repr(exc))
        await message.answer("Не удалось отправить заявку. Попробуйте ещё раз или напишите менеджеру.")

@app.on_event("startup")
async def startup():
    if bot and WEBHOOK_SECRET:
        url = os.getenv("RENDER_EXTERNAL_URL", "").rstrip("/") + "/telegram/webhook"
        if url.startswith("https://"):
            await bot.set_webhook(url, secret_token=WEBHOOK_SECRET, allowed_updates=dp.resolve_used_update_types())

@app.on_event("shutdown")
async def shutdown():
    if bot:
        await bot.session.close()

@app.post("/telegram/webhook")
async def telegram_webhook(request: Request):
    if not bot or not WEBHOOK_SECRET:
        raise HTTPException(503, "Telegram bot is not configured")
    if request.headers.get("X-Telegram-Bot-Api-Secret-Token") != WEBHOOK_SECRET:
        raise HTTPException(403, "Invalid webhook secret")
    update = Update.model_validate(await request.json(), context={"bot": bot})
    await dp.feed_update(bot, update)
    return {"ok": True}

@app.get("/health")
def health():
    return {"status": "ok", "service": "flowlae-api-bot"}
