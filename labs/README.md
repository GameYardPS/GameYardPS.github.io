# GameYard Labs · طرابلس

[المختبرات](https://gameyardps.github.io/labs/#labs) · [السماعات](https://gameyardps.github.io/labs/#sound) · [أيدي التحكم](https://gameyardps.github.io/controller/)

واجهة ويب عربية تعمل على GitHub Pages من دون خادم تطبيقات أو مكتبات من مصادر خارجية. احفظ نتائج الجلسات محليًا أو صدّر تقرير JSON لاستيراده في لوحة الصيانة الخاصة. يتوقف الصوت عند تبديل الأداة أو إخفاء الصفحة. لا ترفع مستوى الصوت للبحث عن تردد لا تسمعه.

| المختبر | حدود القياس |
| --- | --- |
| الصوت | مستوى الميكروفون رقمي بوحدة dBFS. القياسات تتأثر بالكسب ومعالجة النظام. التسجيل مؤقت دون رفع. اتجاه القنوات والضوضاء يقيمهما الفاحص. |
| الشاشة | 12 نمطًا للفحص البصري. يقيس مؤقت المتصفح عدد الإطارات المرصودة. |
| الماوس | بكسل مؤشر لكل بوصة حسب المسافة المدخلة، ومعدل الأحداث المتاحة أثناء الحركة. بعض المفاتيح الجانبية محجوزة. |
| لوحة المفاتيح | توزيع ANSI من 104 مفاتيح. يتجاهل التكرار التلقائي. قد يحجب النظام بعض الاختصارات. |
| الكونسول | قائمة إرشادية ومؤقت. تتطلب الفحوصات جهازًا فعليًا وتدخل الفني. |
| الشهادة | يتحقق المتصفح من التوقيع الرقمي وتاريخ الانتهاء بتوقيت طرابلس. لا توجد مزامنة للإلغاء أو التعديلات اللاحقة. |

تبقى آخر 30 جلسة محفوظة يدويًا داخل هذا المتصفح. الحفظ لنفس الجلسة يحدّث نسختها. ابدأ جلسة جديدة عند تغيير الجهاز. لا تضع بيانات العملاء في التقارير العامة أو على GitHub. لا تنشر أي مفتاح توقيع خاص. ما هو موجود هنا مفتاح تحقق عام فقط.

للتطوير شغّل خادم ملفات محليًا ثم نفّذ `node --test checks.mjs` باستخدام Node 24. حدّث إصدار ذاكرة التخزين في sw.js عند أي تغيير. الخطوط وتراخيصها في FONTS.txt.

## مختبر الصيانة

[مختبر الصيانة](https://gameyardps.github.io/labs/repair/) · [مقارنة HDMI](https://gameyardps.github.io/labs/repair/#hdmi) · [السجل المحلي](https://gameyardps.github.io/labs/repair/#history)

افتح فحصًا جديدًا لكل جهاز وطابق رمز الإصدار مع اللوحة. الخريطة المصوّرة للوحة EDM-010 فقط. على الموديلات الأخرى تتوفر المراجع حسب الموديل وتوثيق صور اللوحة مع مواضع القطع. تحتاج المقارنة إلى قراءات يدوية من فني مؤهل. لا تُدخل بيانات شخصية أو معلومات زبائن في السجل. تجنّب تصوير الأرقام التسلسلية أو الأشخاص. احفظ التقارير قبل مسح بيانات الموقع.

القياسات والسجل والصور محفوظة ضمن بيانات هذا المتصفح لهذا الموقع، وهي منفصلة عن برنامج ويندوز. يمكن تصدير النتائج بصيغة JSON المتوافقة مع نظام المحل، وحفظ تقرير بالصور من الطباعة. يعرض تذييل صفحة الصيانة جاهزية الاستخدام دون اتصال بعد الزيارة الأولى عند توفر التخزين. المراجع الخارجية تحتاج إلى اتصال. انظر [المصادر والتراخيص](repair/REPAIR-NOTICES.txt).

تعمل ملفات الصيانة في المجلد المستقل repair. حدّث معرّف التخزين في repair/sw.js عند تغيير أصوله. لا تعتمد هذه الوحدة على خادم محلي أو نظام تشغيل معين.

## المراجع

- [Audio Test Bench](https://github.com/Michael-pdlsn/Audio-Test-Bench) و[WebAudioSpectrum](https://github.com/deftio/WebAudioSpectrum)
- [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) و[الاستماع الآمن](https://www.who.int/news-room/questions-and-answers/item/deafness-and-hearing-loss-safe-listening)
- [Screen Tester](https://github.com/keshon/screen-tester) و[Monitor Ghosting Test](https://github.com/zRafaF/monitor-ghosting-test)
- [Keyboard Test](https://github.com/rvalieris/keyboardTest) و[Mouse Tester](https://github.com/bhapsalapitra/mousetester-xyz)
- [PS5 support](https://www.playstation.com/en-us/support/hardware/ps5/) و[WebCrypto verification](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/verify)

