# EPIC ROCKET AI

نسخه‌ی اولیه‌ی داشبورد تحلیل آماری Rocket با رابط فارسی، ذخیره‌ی تاریخچه و اتصال پایه به Telegram و Cloudflare.

## امکانات
- مینی‌اپ واکنش‌گرا با ظاهر شیشه‌ای تیره
- ثبت و نگهداری تاریخچه‌ی ضرایب
- تحلیل توصیفی داده‌ها و نمایش توزیع ضرایب
- ثبت ضریب پیشنهادی آزمایشی بر اساس آمار تاریخی (نه پیش‌بینی تضمینی)
- خروجی CSV
- Cloudflare Worker + D1
- endpoint دریافت نتیجه از یک منبع داده‌ی مجاز و تحت کنترل خودتان
- endpoint ساده‌ی webhook تلگرام برای نمایش لینک مینی‌اپ

## محدودیت مهم
این پروژه برای تحلیل و شبیه‌سازی است. به حساب Epic وارد نمی‌شود، موجودی را کنترل نمی‌کند و شرط واقعی ثبت نمی‌کند. برای دریافت داده‌ی زنده فقط از API رسمی/مجاز یا خروجی‌ای استفاده کنید که خودتان مجاز به دریافت آن هستید. هیچ رمز، کوکی نشست یا کلید حساب را در این پروژه وارد نکنید.

## اجرا در حالت محلی
نیازمند Node.js و Wrangler:
```bash
npm install
npm run dev
```
سپس آدرس محلی نمایش‌داده‌شده را باز کنید.

## راه‌اندازی Cloudflare
1. یک Worker بسازید و این مخزن را به آن متصل کنید.
2. یک D1 Database بسازید:
   ```bash
   npx wrangler d1 create epic-rocket-db
   ```
3. شناسه‌ی دیتابیس را در `wrangler.toml` جایگزین کنید.
4. جدول‌ها را بسازید:
   ```bash
   npx wrangler d1 execute epic-rocket-db --file=./schema.sql
   ```
5. مقادیر محرمانه را تنظیم کنید:
   ```bash
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   npx wrangler secret put INGEST_TOKEN
   ```
6. Deploy:
   ```bash
   npm run deploy
   ```

## اتصال تلگرام
- در BotFather یک ربات بسازید.
- آدرس Worker را به‌عنوان Web App URL در منوی ربات تنظیم کنید.
- `TELEGRAM_BOT_TOKEN` را به‌صورت Secret ذخیره کنید.
- برای تنظیم webhook:
  ```bash
  curl -X POST "https://api.telegram.org/bot<YOUR_TOKEN>/setWebhook" \
    -d "url=https://<YOUR_WORKER_DOMAIN>/telegram"
  ```
- در BotFather، دکمه‌ی Menu Button را روی URL مینی‌اپ تنظیم کنید.

## ورود داده
در حال حاضر می‌توانید از داخل داشبورد ضریب‌ها را دستی وارد کنید یا یک منبع داده‌ی مجاز را به endpoint زیر متصل کنید:
`POST /api/round`
Header: `Authorization: Bearer <INGEST_TOKEN>`
Body:
```json
{"multiplier": 2.35, "round_id": "optional-id", "source": "authorized-feed"}
```
این endpoint صرفاً نتیجه‌ی یک دور تمام‌شده را ذخیره می‌کند؛ هیچ عملیاتی روی حساب بازی انجام نمی‌دهد.

## ساختار
- `public/index.html`: مینی‌اپ
- `src/worker.js`: API و webhook
- `schema.sql`: ساختار D1
- `wrangler.toml`: تنظیمات Cloudflare
