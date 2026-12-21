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

### Maintenance

This directory is self-contained. It requires no build, backend, analytics or third-party scripts. Serve it over HTTPS or localhost. Increment the controller cache version in `sw.js` after changing the app. The offline cache is scoped to this directory. Optional external tools open in a separate tab.

From this directory run `node --test tests/check.mjs` with Node 24 for synthetic input, diagnostic math, packet formatting, checksum and temporary calibration tests. These tests do not exercise a physical controller. Verify the model and the firmware on the bench before service. Start with a drift test, keep a copy of the initial readings, and repeat the same tests after an adjustment.

* The standard interface reads browser-exposed axes and button values. System buttons may be reserved. Raw button IDs are more reliable than the drawing on a non-standard mapping.
* PlayStation mode reads full input reports for DualShock 4, DualSense and DualSense Edge. Only the DualSense family provides adaptive trigger effects. The tone uses the current system audio output.
* No permanent calibration writing, firmware flashing, or system-wide remapping is included. The separate temporary adjustment requires user confirmation. Cancelled or interrupted adjustments require a controller power cycle. No model or board estimate is proof of authenticity.
* Turn off effects before disconnecting. Browser close, USB failure and competing applications can interrupt output.
* The store badge is from GameYard. The interactive diagrams and app are custom implementations. Fonts are provided under the licenses in [FONTS.txt](FONTS.txt).

### References and community projects

* [DualShock Tools](https://github.com/dualshock-tools/dualshock-tools.github.io) — PlayStation calibration concepts and controller information
* [DualSense Tester](https://github.com/daidr/dualsense-tester) — testing and Edge profile tools
* [DualSense Explorer](https://github.com/nondebug/dualsense) and the [Linux PlayStation driver](https://github.com/torvalds/linux/blob/master/drivers/hid/hid-playstation.c) — report layout and transport
* [DualSense Doctor](https://github.com/Sufxx/dualsense-doctor) — trigger effect encodings
* [JoyCheck](https://github.com/Joycheck/joycheck) and [Deadzone](https://github.com/hammadxcm/playstation-controller-tester) — cross-platform testing concepts
* MDN [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API) and [WebHID](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API)

