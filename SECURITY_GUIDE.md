# دليل التأمين الشامل وخصوصية البيانات — منصة خدمة مدارس الأحد

تم تطبيق **6 طبقات تأمين متكاملة** داخل المنصة لضمان السرية التامة لبيانات الكنائس والمخدومين ومنع تخزينها أو سحبها بواسطة أي نظام ذكاء اصطناعي (AI):

---

## 1. ضمان عدم تخزين البيانات على أي ذكاء اصطناعي (Zero-AI Guarantee)
- **لا يوجد أي اتصال بأي API ذكاء اصطناعي** (لا OpenAI ولا Gemini ولا Claude ولا أي طرف ثالث) داخل كود المنصة نهائياً؛ بيانات الكنائس والمخدومين تذهب فقط ومباشرة من جهاز المستخدم إلى قاعدة بيانات **Firebase الخاصة بك وحدك** (`sunday-school-platform-c2eb6`).
- تمت إضافة ملف **`robots.txt`** يمنع صراحةً كل زواحف التدريب والذكاء الاصطناعي (`GPTBot`, `ChatGPT-User`, `Google-Extended`, `CCBot`, `ClaudeBot`, `PerplexityBot`, `Bytespider`, `Meta-ExternalAgent`, `Applebot-Extended` وغيرها).
- تمت إضافة وسوم `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noai, noimageai">` و `referrer="no-referrer"` لمنع الأرشفة في محركات البحث أو تسريب الروابط.

## 2. تشفير كلمات السر (Salted SHA-256)
- جميع كلمات السر الجديدة (والمُعاد تعيينها وتغيير كلمة سر الأدمن) يتم تشفيرها داخل المتصفح/التطبيق باستخدام **Web Crypto API (SHA-256 + Salt عشوائي 16 بايت)** قبل إرسالها لقاعدة البيانات، ولا تُحفظ كنص مكشوف أبداً.
- الحسابات القديمة يتم ترقيتها وتشفير كلمة سرها **تلقائياً وبدون أي تدخل** بمجرد أول تسجيل دخول ناجح لها.

## 3. الحماية من التخمين ومحاولات الاختراق (Brute-Force Rate Limiting)
- بعد **5 محاولات دخول خاطئة متتالية** لنفس الرقم، يتم قفل محاولات الدخول مؤقتاً لمدة **5 دقائق** تلقائياً.

## 4. جدار حماية المتصفح (CSP & Clickjacking Shield)
- تم تفعيل **Content Security Policy (CSP)** صارمة تمنع حقن أي سكريبتات خارجية أو إرسال البيانات لأي نطاق غير موثوق.
- تم تفعيل حماية ضد الـ Clickjacking (`window.top !== window.self`) لمنع تضمين المنصة داخل مواقع مشبوهة.

---

## 5. خطوات إلزامية لمرة واحدة من لوحة Firebase Console (لتأمين السحابة 100%)

لإغلاق باب الوصول المباشر لقاعدة البيانات من خارج تطبيقك تماماً، نفّذ هذه الـ 3 خطوات (تستغرق 3 دقائق ومجانية 100%):

### الخطوة الأولى: نشر قواعد الأمان (`database.rules.json`)
1. افتح [Firebase Console](https://console.firebase.google.com) واختر مشروع **`sunday-school-platform-c2eb6`**.
2. من القائمة الجانبية اختر **Build ← Realtime Database ← Rules**.
3. انسخ محتوى ملف `database.rules.json` الموجود في المشروع والصقه مكان القواعد الحالية ثم اضغط **Publish**.
4. تأكد من تفعيل **Anonymous Sign-in** من **Build ← Authentication ← Sign-in method ← Anonymous ← Enable**.

### الخطوة الثانية: تقييد مفتاح الـ API بنطاق موقعك فقط
1. افتح [Google Cloud Console — Credentials](https://console.cloud.google.com/apis/credentials) لنفس المشروع (`sunday-school-platform-c2eb6`).
2. اضغط على مفتاح **Browser key (auto created by Firebase)**.
3. في قسم **Application restrictions** اختر **Websites (HTTP referrers)** وأضف النطاقات التالية فقط:
   - `https://kerochristy2-collab.github.io/*`
   - `https://localhost/*` *(لتطبيق الأندرويد Capacitor)*
4. اضغط **Save**.

### الخطوة الثالثة (اختياري لأعلى مستوى أمان): تفعيل Firebase App Check
- من Firebase Console ← **Build ← App Check**، يمكنك تفعيل **reCAPTCHA v3** للويب و **Play Integrity** للأندرويد لضمان أن الطلبات لقاعدة البيانات لا تأتي إلا من تطبيقك الرسمي فقط.
