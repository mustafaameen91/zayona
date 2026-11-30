# بورصة زيونة

نظام إدارة المبيعات النقدية والأقساط، والمخزن، والصناديق، والرواتب. Next.js 16 و Supabase، ويشتغل كتطبيق PWA.

- المواصفات: [SPEC.md](SPEC.md)
- قائمة المهام: [TODO.md](TODO.md)

## التشغيل محلياً

```bash
npm install
npx supabase start          # يحتاج Docker
cp .env.example .env.local  # واملأ القيم من مخرجات supabase start
npx web-push generate-vapid-keys   # لمفاتيح الإشعارات
node --env-file=.env.local scripts/create-user.mjs <email> <password> "<الاسم>"   # حساب شريك (مدير)
npm run dev                 # http://localhost:3210
```

التسجيل العام مقفول. الحسابات تنسوي بس بـ `scripts/create-user.mjs`، وهو اللي يضيفها لقائمة المدراء (`app_admins`). أي حساب برّا القائمة ما يشوف شي.

## الفحوصات

```bash
npm test          # منطق الأقساط والمبالغ والرفع وواتساب
npm run db:test   # اختبارات قاعدة البيانات (pgTAP)
npx tsc --noEmit && npm run lint
```

## النسخ الاحتياطي

- `scripts/backup.sh`: نسخة يومية لقاعدة البيانات والملفات.
- `scripts/restore.sh --verify|--restore <dir>`: فحص النسخة أو استرجاعها.

الإعدادات مكتوبة بأول كل سكربت.
