# GameYard Controller Lab

[فتح مختبر GameYard](https://gameyardps.github.io/controller/) · [أدوات PlayStation](https://gameyardps.github.io/controller/#studio)

وصّل يد التحكم بكابل بيانات USB أو اربطها من إعدادات Bluetooth، ثم اضغط زرًا والصفحة مفتوحة. يمكنك تجربة الشاشة باللمس أو بلوحة المفاتيح من «وضع التجربة». عند فحص يد عميل، تأكد من ظهور «متصلة» قبل تسجيل النتائج.

| الميزة | حدود الاستخدام |
| --- | --- |
| الأزرار والمحاور | حسب ما يتيحه Gamepad API. افحص القيم الخام عند استخدام يد غير قياسية |
| الانحراف | بُعد متوسط موضع العصا عن المركز خلال ثلاث ثوانٍ. التذبذب هو الجذر التربيعي لمتوسط مربعات المسافة من المتوسط |
| الدائرة | متوسط الخطأ المطلق لأقصى نصف قطر في 48 قطاعًا نسبة إلى دائرة الوحدة. يلزم تغطية الحافة كاملة |
| المعاينة | حفظ الحساسية وتوزيع الأزرار وحدود الزنادين في هذا المتصفح، من دون تعديل إعدادات الألعاب |
| WebHID | يتطلب متصفحًا متوافقًا مثل Chrome أو Edge على الكمبيوتر وإذنًا صريحًا. يفضّل USB. تختلف تقارير Bluetooth حسب النظام والتعريف |
| معايرة مؤقتة على اليد | متاحة فقط لـ DualSense العادية عبر USB مع تحقق مسبق من اللوحة وإصدار البرنامج ووضع الحفظ المؤقت. أطفئ اليد بالكامل لاسترجاع القيم المحفوظة أو بعد انقطاع المعايرة |
| التقارير | تُحفظ آخر 20 نسخة في تخزين الموقع المحلي. استخدم رقم صيانة وتجنب البيانات الشخصية. يمكن التصدير بصيغة JSON والطباعة أو الحفظ PDF من المتصفح |

### الفحص المتقدم وملفات Edge

- افتح [الفحص المتقدم](https://gameyardps.github.io/controller/#diagnostics) في Chrome أو Edge على الكمبيوتر. وصّل DualSense أو DualSense Edge بكابل بيانات USB، اختر «اتصال WebHID» واضغط زرًا. أغلق أي برنامج آخر يتحكم في اليد.
- افحص حالة الشحن والصوت. اضغط «قراءة عدادات الاستخدام» للحصول على البيانات التي يتيحها الإصدار. قد يظهر وقت التشغيل فقط. عدادات الشحن والضغط والحركة تقديرية، وقد تعود للصفر أو تتغير بعد الصيانة. لا تعتمد عليها لتحديد عمر اليد أو أصالتها. الأرقام التسلسلية مخفية جزئيًا وتُستبعد من تقارير الصيانة.
- ثبّت اليد على سطح مستوٍ واضغط «قياس لمدة 5 ثوانٍ». يسجّل الاختبار الفواصل بين وصول تقارير WebHID إلى المتصفح وتشتت قيم الجيروسكوب والتسارع الخام. يمكن مقارنة USB وBluetooth إذا أرسل الاتصال اللاسلكي تقارير كاملة. لا يشير معدل التقارير إلى تأخير اللعب.
- افتح [ملفات DualSense Edge](https://gameyardps.github.io/controller/#edge) واختر «قراءة الملفات» قبل التعديل. خانة Fn + △ محمية. تفتح البطاقات خانات التحرير. لتفعيل ملف على اليد استخدم Fn مع □ أو × أو ○.
- يمكنك تجهيز مسودات دون اتصال، أو تعديل ملف مقروء، أو نسخ ملف بين الخانات، أو اختيار قالب. اضبط منحنيات الاستجابة والمنطقة الميتة وقوة التأثيرات ونطاق الزنادين وتعيين الأزرار الخلفية، ثم جرّب الملف. الرسم تقدير خطي بين النقاط. استخدم إعداد المثلث على اليد عند مقارنة المنحنيات.
- من «ملفاتي» صدّر JSON قبل أي تعديل. يتوفر استيراد ملفات GameYard.Edge والإعدادات المتوافقة من DualSense Tester للمنحنيات الستة القياسية. تُستبعد أوامر الجهاز والبيانات الخام من الاستيراد. الحفظ المحلي والنسخ الاحتياطية في هذا المتصفح فقط، بحد أقصى 40 نسخة. احتفظ بنسخة مستقلة قبل مسح بيانات الموقع.
- **الحفظ على اليد تجريبي ويغيّر الخانة فعليًا بعد تأكيد منفصل.** لا تجرّبه أول مرة على ملف زبون. استخدم خانة فارغة على يد اختبار، ثم تحقّق من النتيجة ببرنامج PlayStation Accessories. لا تفصل USB ولا تغلق الصفحة أثناء الحفظ. يستبعد التطبيق الخانات غير المعروفة، ويعيد قراءة الخانة قبل التغيير، ويحفظ نسخة محلية من الإعدادات السابقة إن وُجدت، ثم يقرأ النتيجة للمطابقة. عند تعذر التحقق، أعد قراءة الخانات وافحصها قبل أي محاولة أخرى.
- أُجريت اختبارات برمجية ومحاكاة للتقارير وتجارب للواجهة. ما زال اختبار التوافق على جهاز فعلي مطلوبًا.


### Maintenance

This directory is self-contained. It requires no build, backend, analytics or third-party scripts. Serve it over HTTPS or localhost. Increment the controller cache version in `sw.js` after changing the app. The offline cache is scoped to this directory. Optional external tools open in a separate tab.

From this directory run `node --test tests/*.mjs` with Node 24 for synthetic input, diagnostic math, packet formatting, checksums, temporary calibration, sensor stability, diagnostic counters and synthetic Edge profile transactions. These tests do not exercise a physical controller. Verify the model and the firmware on the bench before service. Start with a drift test, keep a copy of the initial readings, and repeat the same tests after an adjustment.

* The standard interface reads browser-exposed axes and button values. System buttons may be reserved. Raw button IDs are more reliable than the drawing on a non-standard mapping.
* PlayStation mode reads full input reports for DualShock 4, DualSense and DualSense Edge. Only the DualSense family provides adaptive trigger effects. The tone uses the current system audio output.
* Only the dedicated Edge editor can persist changes to a custom onboard button profile. General Customize settings stay in the browser. The site does not write factory calibration data permanently or flash firmware. The separate temporary adjustment requires user confirmation. Cancelled or interrupted adjustments require a controller power cycle. No model or board estimate is proof of authenticity.
* Turn off effects before disconnecting. Browser close, USB failure and competing applications can interrupt output.
* The store badge is from GameYard. The interactive diagrams and app are custom implementations. Fonts are provided under the licenses in [FONTS.txt](FONTS.txt).

### References and community projects

* [DualShock Tools](https://github.com/dualshock-tools/dualshock-tools.github.io) — PlayStation calibration concepts and controller information
* [PlayStation Support for PS5](https://www.playstation.com/en-gb/support/hardware/set-up-edge-controller/) and [PC](https://www.playstation.com/en-us/support/hardware/set-up-edge-pc/) — profile slots, shortcuts and official sensitivity settings
* [DualSense Tester](https://github.com/daidr/dualsense-tester) — profiles, response curves, input reports and diagnostic layouts. See [NOTICES.txt](NOTICES.txt) for the MIT license.
* [Titania](https://github.com/neptuwunium/titania) and [Edge web profile manager](https://github.com/steffalon/dualsense-edge-profile-web-application) — independent descriptions of Edge reports and USB profile handling
* [DualSense Explorer](https://github.com/nondebug/dualsense) and the [Linux PlayStation driver](https://github.com/torvalds/linux/blob/master/drivers/hid/hid-playstation.c) — report layout and transport
* [DualSense Doctor](https://github.com/Sufxx/dualsense-doctor) — trigger effect encodings
* [JoyCheck](https://github.com/Joycheck/joycheck) and [Deadzone](https://github.com/hammadxcm/playstation-controller-tester) — cross-platform testing concepts
* MDN [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API) and [WebHID](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API)

