# خطة النقل الكاملة إلى Supabase (PostgreSQL + RLS) كبديل آمن لـ Firebase

هذا الدليل يجهّز لك النقل الكامل لمنصة **خدمة مدارس الأحد** إلى **Supabase (PostgreSQL)** — مع **عزل تام لكل كنيسة على مستوى قاعدة البيانات (Row Level Security)** ودخول بالكود السري فقط بدون أي كشف لقائمة الكنائس.

---

## لماذا Supabase أقوى وأكثر أماناً من Firebase؟
1. **قاعدة بيانات PostgreSQL حقيقية ومشفّرة بالكامل** (تشفير أثناء التخزين والنقل + نسخ احتياطي يومي).
2. **Row Level Security (RLS):** حماية على مستوى السيرفر نفسه تضمن أن أي مستخدم لا يستطيع قراءة أو تعديل سطر واحد خارج كنيسته — حتى لو حاول التلاعب بكود المتصفح.
3. **الدخول بالكود فقط (`resolve_church_by_code`):** لا يوجد أي Endpoint عام يعرض قائمة الكنائس؛ الدالة الآمنة تقبل كوداً واحداً وتعيد الكنيسة المطابقة له فقط.
4. **ملاحظات الافتقاد السرية (`followup_logs`):** محمية بسياسة RLS مستقلة تمنع أي مخدوم من الوصول إليها على مستوى السيرفر.
5. **باقة مجانية سخية:** 500 MB PostgreSQL + 1 GB Storage + 50,000 مستخدم نشط شهرياً مجاناً، ومع التزام كامل بعدم استخدام بياناتك في أي تدريب AI.

---

## خطوات التفعيل (5 دقائق فقط)

### الخطوة 1: إنشاء مشروع Supabase مجاني
1. افتح [supabase.com](https://supabase.com) وسجّل الدخول (يمكنك الدخول بحساب GitHub).
2. اضغط **New Project**، واختر اسماً للمشروع (مثل `sunday-school-platform`) واختر أقرب منطقة لمصر (**Frankfurt / EU Central**).
3. اختر كلمة سر قوية لقاعدة البيانات واضغط **Create new project**.

### الخطوة 2: تشغيل ملف القواعد والجداول (`supabase/schema.sql`)
1. من القائمة الجانبية في Supabase افتح **SQL Editor**.
2. انسخ محتوى ملف **`supabase/schema.sql`** بالكامل والصقه في المحرر ثم اضغط **Run**.
3. ستُنشأ الجداول (`churches`, `church_memberships`, `church_states`, `followup_logs`, `platform_broadcasts`) مع تفعيل **RLS** ودالة **`resolve_church_by_code`** تلقائياً.

### الخطوة 3: جلب مفاتيح الربط
1. من **Project Settings ← API** انسخ:
   - **Project URL** (مثل `https://xxxxx.supabase.co`)
   - **anon / public key**
2. ابعتلي الـ **Project URL** والـ **anon key** (أو ضعهم في `supabase/supabase-adapter.js`)، وسأقوم بربط `index.html` مباشرة بـ Supabase ونقل بياناتك من Firebase بضغطة زر!

### الخطوة 4 (اختياري): تصدير بياناتك الحالية من Firebase
- من Firebase Console ← **Realtime Database ← ⋮ (الثلاث نقاط) ← Export JSON**، احتفظ بنسخة احتياطية دائماً قبل النقل.
