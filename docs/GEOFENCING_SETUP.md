# دليل إعداد نظام Geofencing والإشعارات الذكية — DOSE

## 1. ما الذي يعمل فعلياً في نسخة الويب (PWA) الحالية؟
- **لوحة إعدادات التاجر (`Geofencing Settings`)**: داخل `الإعدادات ← Geofencing Settings`:
  - تفعيل/تعطيل النظام والإشعارات التسويقية.
  - اختيار موقع المحل على خريطة Google Maps التفاعلية مع دائرة نصف القطر المباشرة أو زر «موقعي الحالي».
  - اختيار نصف القطر: `100`، `250`، `500` (افتراضي)، `1000`، `2000` متر.
  - أوقات عمل المحل (أيام الأسبوع + وقت الفتح والإغلاق).
  - الفاصل الزمني الأدنى بين إشعارين (الافتراضي `24` ساعة) مع **منع تكرار مفروض داخل `firestore.rules`**.
  - تخصيص عنوان ونص الإشعار + ربطه بعرض نشط أو منتج + زر **إرسال إشعار تجريبي**.
  - سجل أحداث وتشخيص محفوظ في `stores/{storeId}/geofence_events`.
- **نظام الزبائن والأجهزة المتعددة**: داخل `الإعدادات ← إشعارات القرب من المحل`:
  - موافقة صريحة مع نافذة توضح سبب طلب الصلاحية قبل الطلب من المتصفح.
  - إيقاف/إعادة تفعيل الإشعارات التسويقية أو إلغاء الموافقة في أي وقت.
  - تسجيل كل جهاز ورمز FCM (إذا توفر `VITE_FIREBASE_VAPID_KEY`) في `stores/{storeId}/customers/{uid}/devices/{deviceId}`.
  - رصد الاقتراب في **الواجهة أثناء فتح التطبيق فقط** باستخدام `watchPosition` مع فلترة دقة GPS وعدم حفظ سجل تحركات الزبون.

> **تنبيه تقني مهم:** على متصفحات الويب وPWA (خصوصاً Safari على iOS وChrome على Android)، لا يدعم النظام تشغيل Geofencing بشكل موثوق عند **إغلاق المتصفح بالكامل**. لتفعيل Geofencing الحقيقي في الخلفية، يُوصى بإضافة تطبيق هاتف مرافق (Flutter أو Expo) يتصل بنفس مشروع Firebase وقاعدة بيانات Firestore الحالية دون إلغاء الموقع.

---

## 2. تفعيل مفاتيح FCM Web Push (VAPID)
1. افتح Firebase Console ← اختر المشروع ← **Project Settings** ← تبويب **Cloud Messaging**.
2. ضمن **Web Push certificates** اضغط **Generate key pair**.
3. أضف المفتاح العام الناتج في متغير البيئة (أو إعدادات الاستضافة / Secrets):
   ```env
   VITE_FIREBASE_VAPID_KEY="YOUR_PUBLIC_VAPID_KEY"
   ```
4. للخلفية الحقيقية لإرسال Push من الخادم، يمكن إضافة Cloud Function تستمع إلى `stores/{storeId}/geofence_events` أو جدولة حملات وتُرسل عبر Firebase Admin SDK إلى رموز `pushToken` المسجلة في `customers/{uid}/devices`.

---

## 3. صلاحيات Android وiOS المطلوبة (لتطبيق مرافق APK / IPA)
### Android (`android/app/src/main/AndroidManifest.xml`)
```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
```
- **Android 10+**: اطلب `ACCESS_FINE_LOCATION` أولاً في السياق، ثم اطلب `ACCESS_BACKGROUND_LOCATION` فقط بعد موافقة صريحة من المستخدم.
- **Android 13+**: اطلب `POST_NOTIFICATIONS`.

### iOS (`ios/Runner/Info.plist`)
```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>نستخدم موقعك لإعلامك بعروض محل العطور عند اقترابك من المتجر.</string>
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>نستخدم موقعك في الخلفية لإرسال إشعارات العروض عند اقترابك من محل العطور حتى عند إغلاق التطبيق.</string>
<key>UIBackgroundModes</key>
<array>
  <string>location</string>
  <string>remote-notification</string>
</array>
```

---

## 4. خطة الاختبار اليدوي (10 حالات)
1. **دخول النطاق أثناء فتح التطبيق** → يجب إرسال إشعار ترحيبي وتسجيل `ENTER_SENT`.
2. **الخروج من النطاق** → يجب عدم إرسال أي إشعار عند المغادرة.
3. **إعادة الدخول قبل مرور 24 ساعة** → يجب تخطي الإرسال (محمي بـ `firestore.rules`) وتسجيل `SKIPPED_COOLDOWN`.
4. **الدخول بعد مرور 24 ساعة (أو بعد تعديل الفاصل للتجربة إلى ساعة)** → يجب إرسال إشعار جديد.
5. **المحل مغلق (خارج أوقات العمل)** → يجب التخطي وتسجيل `SKIPPED_CLOSED`.
6. **تعطيل النظام أو الإشعارات التسويقية من التاجر** → تتوقف المراقبة فوراً.
7. **إلغاء موافقة الزبون** → يتوقف `watchPosition` ويُحدَّث الجهاز في Firestore.
8. **رفض صلاحية الموقع** → تظهر رسالة واضحة مع حالة «تم رفض الإذن» دون تعطل التطبيق.
9. **دقة GPS ضعيفة (`accuracy > maxAccuracyMeters`)** → يتم تجاهل القراءة وتسجيل `SKIPPED_ACCURACY`.
10. **انقطاع الإنترنت (Offline)** → تتوقف محاولات الإرسال بأمان مع إبقاء التطبيق يعمل.

## 5. ما لا يمكن اختباره بدون جهاز حقيقي
- دقة GPS الفعلية والتنقل الجغرافي الحقيقي حول المحل (يُنصح بالاختبار في الشارع أو باستخدام محاكي الموقع Mock Location).
- عرض إشعارات النظام المنبثقة على شاشة القفل في iOS Safari وAndroid Chrome.
- Geofencing في الخلفية عند إغلاق التطبيق كلياً (يتطلب التطبيق المرافق على هاتف فعلي).
