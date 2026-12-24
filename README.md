# GameYard PS4 Multi-Firmware Host

واجهة GameYard عربية لتشغيل GoldHEN مع اختيار المحرك المناسب تلقائيًا ودعم التخزين دون اتصال.

## الإصدارات المذكورة في تحديث 6 أكتوبر 2026

- 7.00–8.52
- 9.00–9.60
- 10.00–11.02
- 11.50–12.02
- 12.50–13.00
- 13.02–13.52

## المصدر

تعتمد ملفات التشغيل متعددة الإصدارات على مجلد `g2all` من مستودع `gamerhack/gamerhack.github.io` عند المراجعة:

`066f5b456f2fb9da47bfb7f6b9ddc8e599cee30f`

يسجّل تحديث 6 أكتوبر 2026 إصدار GoldHEN `v2.4b18.12`، ويسجّل تحديث 14 نوفمبر 2026 إصدار `v2.4b18.14`.

التعديلات الخاصة بـGameYard محصورة في الواجهة، التوجيه حسب الإصدار، رسائل الحالة، الصور، وملفات التخزين. ملفات المحرك الأصلية محفوظة مع إشعارات ترخيصها.

## النشر

ارفع محتويات المجلد إلى جذر مستودع GitHub Pages، ثم فعّل Pages من الفرع `main` والمجلد الجذر `/`.

بعد أول زيارة ناجحة، اختر تثبيت الملفات وانتظر اكتمال الحفظ، ثم عُد إلى الواجهة واضغط تشغيل GoldHEN. احتفظ بذكر المصدر الأصلي عند إعادة النشر.


## Afterglow Web — 2026-11-04

PS4 14.00 now routes to `afterglow/index.html`. Existing PS4 7.00–13.52 routes, runtime files, payloads and cache behavior are preserved. This is separate from the PS5 website.

Source: https://github.com/well0nez/afterglow-web at acf25a831725f0d44fcb64725d4ce35acbba8f9d, with the same runtime files verified for Hazzaz and MOSGAME. Only branding, language, landing-page firmware guards and cache entries are customized. Original engine JavaScript and payload bytes are preserved. Source and AGPL/MIT license notices are included in `afterglow/`. Physical PS4 execution remains untested in this development environment.

## تحديث هوية GameYard — 2026-11-10

تم تحديث الصفحة الرئيسية وصفحات تثبيت الكاش وواجهة Afterglow بإضافة الصورة الشخصية الكرتونية والشعار الأخضر الجديد. تم تضمين الصور في ملفات التخزين دون اتصال مع الإبقاء على منطق الاستغلال والحمولات وأسماء ملفات التشغيل الأصلية دون تغيير. لا توجد اختبارات تشغيل على جهاز PS4 حقيقي لهذا التحديث البصري.

## إصلاح الصور والتوافق مع متصفح PS4 — v6

الصور السابقة كانت تالفة أثناء رفع الملفات. تم رفع صورتَي الهوية الجديدتين مع التحقق من Git blob SHA1 مطابقًا للملفات المحلية، وإصلاح مساحات الواجهة باستبدال دوال CSS الحديثة غير المدعومة في بعض متصفحات PS4. تحديث manifests لإجبار إعادة التخزين. لا تغيير في JavaScript الخاص بالاستغلال أو payload binaries. لم يُختبر على PS4 حقيقي بعد.

## PS4 14.02 and automatic GoldHEN — 2026-11-14

The host automatically detects the firmware, saves its offline files on the first visit, then starts GoldHEN without install or launch clicks. Earlier firmware keeps its existing engine and payload bytes. Each firmware cache group has an independent revision marker. Downloads and updates finish before an engine is loaded; a cache error stops the attempt and displays a retry control.

PS4 14.02 uses the isolated `webkitty/` route, pinned to ArabPixel/WebKitty commit `8c8ee71bc7622dcb80713889029d6a16c8a269ab`, with its unmodified six engine modules and GoldHEN v2.4b18.14. See `webkitty/UPSTREAM.json`, source headers and licenses. No runtime assets are fetched from another shop's site. The existing shop artwork, colors, contact information and older firmware routes are preserved.

Open the main site URL online for the first save. If Application Cache is unavailable, the host can run online without claiming offline support. Completed/restored 14.xx attempts wait for a fresh visit to the main URL before another attempt. Physical PS4 execution has not been tested in this development environment.

Verification: `node tools/verify-host.mjs`.

## Offline resume correction — 2026-11-14

A failed online manifest check now resumes the existing complete cache when Application Cache returns to IDLE or has an update ready. UNCACHED, incomplete and OBSOLETE states still stop instead of reporting a successful save. Existing firmware cache markers are retained; a failed update does not advance their revision. The exact 14.00 execution URL, including its query string, is explicitly cached so offline navigation does not depend on a previous online execution having saved it as an implicit master entry. Regression checks cover these offline states; physical PS4 offline execution remains unverified here.

## PS4 14.04 عبر GamerReady — 2026-12-17

أُضيف مسار مستقل داخل `1404/` من الموقع المنشور [GamerReady op1](https://gamerready.github.io/op1/) بتاريخ 17 ديسمبر 2026. يكتشف المسار إصدار الجهاز، ويحفظ الملفات للاستخدام دون اتصال، ويعرض اختيار GoldHEN أو HEN. تحتفظ ملفات JavaScript وBIN ببصمات SHA-256 للنسخة المنشورة، وتوجد البصمات في `1404/UPSTREAM.json`.

التعديلات الخاصة بـGameYard محصورة في `1404/index.html` و`1404/load.html` و`1404/cache.appcache` وصورة الهوية. مسارات الإصدارات السابقة وملفاتها باقية كما كانت. أُضيف توجيه 14.04 فقط إلى `1404/index.html`.

تمت اختبارات بنية الملفات، الكاش، اختيار GoldHEN/HEN، وتطابق ملفات المحرك محليًا. لم يُختبر تشغيل الثغرة على جهاز PS4 فعلي في بيئة التطوير.

## PS4 14.05 عبر GamerReady — 2026-12-24

أُضيف مسار مستقل داخل `1405/` مبني على نسخة GamerReady/op1 المثبتة عند commit `947f9b9815d51eeeea4390906e0ca11ee50c09f0`. يعتمد المسار على `chain_1405.js` و`rpc_worker_1405.js` وخط 14.05 المنشور مع خطتي GoldHEN/HEN، وتوجد بصمات SHA-256 لملفات التشغيل في `1405/UPSTREAM.json`.

التعديلات الخاصة بـGameYard محصورة في صفحة الاختيار، صفحة التحميل، ملف الكاش وإشعار المصدر. ملفات المحرك والخطوط والحمولات نُقلت كما هي من المصدر المثبت، مع إبقاء مسار 14.04 وجميع المسارات الأقدم دون تغيير. يوجّه `host.js` جهاز 14.05 إلى `1405/index.html` فقط.

هذا المسار تجريبي؛ تم التحقق من سلامة الملفات والبنية محليًا ولم يُختبر التنفيذ على جهاز PS4 فعلي داخل بيئة التطوير. لا يُنصح بتحديث جهاز يعمل على 14.04 إلى 14.05 لمجرد تجربة هذا المسار.
