# دليل نشر التطبيق كـ APK رسمي مجاني + Google Play + iOS

التطبيق جاهز بالفعل كـ **PWA متكامل** (`manifest.json` + `sw.js` + أيقونات `192x192` و `512x512` + صفحة `privacy-policy.html`) ومستضاف مجاناً على GitHub Pages:
`https://kerochristy2-collab.github.io/church-ministry-platform/index.html`

---

## 1) أسرع وأأمن طريقة مجانية 100% لعمل ملف APK رسمي (بدون أي رسوم)

استخدم موقع **PWABuilder** الرسمي من مايكروسوفت (مجاني بالكامل):

1. افتح [https://www.pwabuilder.com](https://www.pwabuilder.com).
2. الصق رابط التطبيق:
   `https://kerochristy2-collab.github.io/church-ministry-platform/index.html`
   واضغط **Start**.
3. اضغط **Package For Stores** ← اختر **Android** ← اضغط **Generate Package**.
4. ستحصل فوراً على ملف مضغوط مجاني يحتوي على:
   - **`app-release-signed.apk`** ← ملف APK رسمي موقّع وجاهز للتثبيت والمشاركة مباشرة على واتساب أو تليجرام مجاناً 100%!
   - **`app-release-bundle.aab`** ← الملف الرسمي المطلوب للرفع على **Google Play Store**.
   - **`signing.keystore`** ← احتفظ بهذا الملف في مكان آمن جداً (هو مفتاح التحديثات المستقبلية).
   - **`assetlinks.json`** ← ارفعه داخل المستودع في المسار `.well-known/assetlinks.json` لإخفاء شريط عنوان المتصفح تماماً ليظهر التطبيق كأنه Native 100%.

> **الميزة الكبرى:** أي تعديل ترفعه مستقبلاً على `index.html` في GitHub يظهر تلقائياً عند كل المستخدمين داخل الـ APK بدون الحاجة لبناء APK جديد!

---

## 2) الرفع الرسمي على Google Play Store

1. افتح حساب مطور على [Google Play Console](https://play.google.com/console) (**رسوم $25 مرة واحدة مدى الحياة**).
2. أنشئ تطبيق جديد وارفع ملف **`app-release-bundle.aab`** من الخطوة السابقة.
3. أضف رابط سياسة الخصوصية الجاهز في المستودع:
   `https://kerochristy2-collab.github.io/church-ministry-platform/privacy-policy.html`
4. أضف لقطات شاشة (Screenshots) وأيقونة `512x512` (`icon-512.png`).
5. **الاختبار المغلق (Closed Testing):** أضف 12 إيميل من خدام ومخدومين الأسرة لتجربة التطبيق 14 يوم متواصل، ثم اضغط **Apply for Production** لينزل رسمياً على Google Play.

---

## 3) تشغيله على الآيفون (iOS) — مجاناً أو عبر App Store

- **المجاني 100% (فوراً بدون $99/سنة):**
  يفتح مستخدم الآيفون الرابط في **Safari** ← يضغط زر المشاركة (Share) ← **Add to Home Screen (إضافة للشاشة الرئيسية)**، فيظهر بأيقونته الكاملة وبملء الشاشة مثل أي تطبيق App Store.
- **الرفع على Apple App Store:**
  يتطلب حساب Apple Developer ($99 سنوياً) + تغليف التطبيق بـ **Capacitor** (`npx cap init` + `npx cap add ios`) وبنائه عبر Xcode على جهاز Mac أو خدمة بناء سحابية.

---

## 4) تفعيل حماية Firebase Security Rules (مجاني 100% على باقة Spark)

1. افتح **Firebase Console ← Authentication ← Sign-in method** وفعّل **Anonymous**.
2. افتح **Realtime Database ← Rules** والصق محتوى ملف `database.rules.json` الموجود في المستودع واضغط **Publish**.
