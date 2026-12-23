import { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  Clock,
  Info,
  Loader2,
  MapPin,
  Radar,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  getGeofenceSettings,
  listStoreGeofenceEvents,
  recordTestGeofenceNotification,
  saveGeofenceSettings,
} from '../../lib/doseService';
import {
  GEOFENCE_MESSAGE_PRESETS,
  GEOFENCE_RADIUS_OPTIONS,
  WEEKDAY_LABELS_AR,
  createDefaultGeofenceSettings,
  isStoreOpenNow,
  showLocalBrowserNotification,
} from '../../lib/geofence';
import type {
  GeofenceEventDoc,
  GeofenceRadiusM,
  GeofenceSettingsDoc,
  OfferDoc,
  ProductDoc,
  UserProfile,
} from '../../types/dose';
import { GeofenceMapPicker } from './GeofenceMapPicker';

interface GeofencingSettingsViewProps {
  storeId: string;
  storeName: string;
  merchantProfile: UserProfile;
  offers: OfferDoc[];
  products: ProductDoc[];
  onFeedback: (msg: string) => void;
}

const EVENT_LABELS: Record<GeofenceEventDoc['type'], { label: string; cls: string }> = {
  ENTER_SENT: { label: 'تم الإرسال', cls: 'bg-emerald-500/15 text-emerald-500' },
  TEST_SENT: { label: 'تجريبي', cls: 'bg-[#D4AF37]/15 text-[#D4AF37]' },
  SKIPPED_COOLDOWN: { label: 'تخطي (فاصل زمني)', cls: 'bg-amber-500/15 text-amber-500' },
  SKIPPED_CLOSED: { label: 'تخطي (خارج الدوام)', cls: 'bg-slate-500/15 text-slate-400' },
  SKIPPED_ACCURACY: { label: 'تخطي (دقة GPS)', cls: 'bg-orange-500/15 text-orange-500' },
  ERROR: { label: 'خطأ', cls: 'bg-rose-500/15 text-rose-500' },
};

export function GeofencingSettingsView({
  storeId,
  storeName,
  merchantProfile,
  offers,
  products,
  onFeedback,
}: GeofencingSettingsViewProps) {
  const [form, setForm] = useState<GeofenceSettingsDoc>(() =>
    createDefaultGeofenceSettings(storeId, merchantProfile.uid),
  );
  const [events, setEvents] = useState<GeofenceEventDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, evs] = await Promise.all([
        getGeofenceSettings(storeId),
        listStoreGeofenceEvents(storeId),
      ]);
      if (cfg) {
        setForm(cfg);
      } else {
        setForm(createDefaultGeofenceSettings(storeId, merchantProfile.uid));
      }
      setEvents(evs);
    } finally {
      setLoading(false);
    }
  }, [storeId, merchantProfile.uid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleDay = (day: number) => {
    setForm((prev) => {
      const exists = prev.openDays.includes(day);
      const nextDays = exists
        ? prev.openDays.filter((d) => d !== day)
        : [...prev.openDays, day].sort((a, b) => a - b);
      return { ...prev, openDays: nextDays };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await saveGeofenceSettings(storeId, merchantProfile.uid, {
        enabled: form.enabled,
        marketingNotificationsEnabled: form.marketingNotificationsEnabled,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        radiusMeters: form.radiusMeters,
        cooldownHours: Number(form.cooldownHours) || 24,
        maxAccuracyMeters: Number(form.maxAccuracyMeters) || 150,
        openDays: form.openDays.length > 0 ? form.openDays : [0, 1, 2, 3, 4, 6],
        openTime: form.openTime,
        closeTime: form.closeTime,
        notificationTitle: form.notificationTitle,
        notificationBody: form.notificationBody,
        linkedOfferId: form.linkedOfferId || undefined,
        linkedProductName: form.linkedProductName || undefined,
      });
      setForm(saved);
      onFeedback('تم حفظ إعدادات Geofencing في قاعدة البيانات بنجاح.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'تعذّر حفظ إعدادات Geofencing.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    try {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => undefined);
      }
      const title = form.notificationTitle.trim() || `🌸 أنت قريب من ${storeName}!`;
      const body = form.notificationBody.trim() || '✨ رائحتك المفضلة تنتظرك!';
      const deliveredNative = await showLocalBrowserNotification(
        title,
        body,
        `dose_gf_test_${storeId}`,
      );
      await recordTestGeofenceNotification({
        storeId,
        actorUid: merchantProfile.uid,
        actorName: merchantProfile.fullName,
        title,
        body,
        linkedOfferId: form.linkedOfferId,
      });
      const evs = await listStoreGeofenceEvents(storeId);
      setEvents(evs);
      onFeedback(
        deliveredNative
          ? 'تم إرسال الإشعار التجريبي للجهاز وتسجيله في سجل الأحداث.'
          : 'تم تسجيل الإشعار التجريبي في السجل (اسمح بإشعارات المتصفح لظهوره كإشعار منبثق).',
      );
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'تعذّر إرسال الإشعار التجريبي.');
    } finally {
      setTesting(false);
    }
  };

  const openNow = isStoreOpenNow(form);
  const activeOffers = offers.filter((o) => o.isActive);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500 dark:text-[#A0A5B8]">
        جاري تحميل إعدادات Geofencing...
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <form
        onSubmit={(e) => void handleSave(e)}
        className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-5"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center shrink-0">
              <Radar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Geofencing Settings — التسويق الجغرافي الذكي</h2>
              <p className="text-xs text-slate-500 dark:text-[#A0A5B8]">
                إشعارات تلقائية للزبائن الموافقين عند اقترابهم من المحل أثناء فتح التطبيق
              </p>
            </div>
          </div>
          <span
            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
              openNow
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-[#A0A5B8]'
            }`}
          >
            {openNow ? 'المحل مفتوح الآن' : 'المحل مغلق الآن'}
          </span>
        </div>

        {/* Honest PWA Capability Notice */}
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-3.5 flex items-start gap-2.5 text-[11px] text-amber-800 dark:text-amber-200 leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
          <p>
            تطبيق <strong>DOSE</strong> يعمل حالياً كتطبيق ويب تقدمي (PWA). لذلك يعمل رصد الاقتراب في{' '}
            <strong>الواجهة أثناء فتح التطبيق فقط</strong> مع احترام خصوصية الزبون. لتفعيل التتبع الحقيقي في
            الخلفية أثناء إغلاق المتصفح على Android وiOS يُنصح بإضافة تطبيق هاتف مرافق (Flutter أو Expo).
          </p>
        </div>

        {/* Master Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/10 p-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-bold">تفعيل نظام Geofencing</p>
              <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                تشغيل أو إيقاف رصد دخول النطاق الجغرافي
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
              className="w-5 h-5 accent-[#D4AF37] cursor-pointer shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/10 p-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-bold">تفعيل الإشعارات التسويقية</p>
              <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                إرسال الرسائل الترويجية للزبائن داخل النطاق
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.marketingNotificationsEnabled}
              onChange={(e) =>
                setForm((p) => ({ ...p, marketingNotificationsEnabled: e.target.checked }))
              }
              className="w-5 h-5 accent-[#D4AF37] cursor-pointer shrink-0"
            />
          </label>
        </div>

        {/* Interactive Map Picker & Coordinates */}
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
          <GeofenceMapPicker
            latitude={form.latitude}
            longitude={form.longitude}
            radiusMeters={form.radiusMeters}
            onChangeCoords={(lat, lng) =>
              setForm((p) => ({ ...p, latitude: lat, longitude: lng }))
            }
          />
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-600 dark:text-[#A0A5B8]">خط العرض (Latitude)</span>
              <input
                type="number"
                step="0.000001"
                dir="ltr"
                min={-90}
                max={90}
                required
                value={form.latitude}
                onChange={(e) =>
                  setForm((p) => ({ ...p, latitude: Number(e.target.value) }))
                }
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm font-mono"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-bold text-slate-600 dark:text-[#A0A5B8]">خط الطول (Longitude)</span>
              <input
                type="number"
                step="0.000001"
                dir="ltr"
                min={-180}
                max={180}
                required
                value={form.longitude}
                onChange={(e) =>
                  setForm((p) => ({ ...p, longitude: Number(e.target.value) }))
                }
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm font-mono"
              />
            </label>
          </div>
          <p className="text-[10px] text-slate-400">
            باستخدام هذه الخريطة فإنك تخضع لـ{' '}
            <a
              href="https://maps.google.com/help/terms_maps/"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[#D4AF37]"
            >
              شروط خدمة Google Maps للمستخدم النهائي
            </a>
            .
          </p>
        </div>

        {/* Radius Presets */}
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#D4AF37]" />
              نصف قطر التنبيه (الافتراضي: 500 متر)
            </span>
            <span className="font-bold text-[#D4AF37] tabular-nums">{form.radiusMeters} متر</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {GEOFENCE_RADIUS_OPTIONS.map((r: GeofenceRadiusM) => (
              <button
                key={r}
                type="button"
                onClick={() => setForm((p) => ({ ...p, radiusMeters: r }))}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold tabular-nums border cursor-pointer transition-colors ${
                  form.radiusMeters === r
                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#12141D]'
                    : 'bg-slate-50 dark:bg-[#12141D] border-slate-200 dark:border-white/15 text-slate-700 dark:text-[#A0A5B8] hover:border-[#D4AF37]/50'
                }`}
              >
                {r} م
              </button>
            ))}
          </div>
        </div>

        {/* Opening Hours */}
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
          <p className="text-xs font-bold flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#D4AF37]" />
            أوقات عمل المحل (لا تُرسل إشعارات خارج الدوام)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_LABELS_AR.map((w) => {
              const selected = form.openDays.includes(w.day);
              return (
                <button
                  key={w.day}
                  type="button"
                  onClick={() => toggleDay(w.day)}
                  className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    selected
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#D4AF37]'
                      : 'bg-slate-50 dark:bg-[#12141D] border-slate-200 dark:border-white/10 text-slate-500 dark:text-[#A0A5B8]'
                  }`}
                >
                  {w.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-[#A0A5B8]">وقت الفتح</span>
              <input
                type="time"
                dir="ltr"
                required
                value={form.openTime}
                onChange={(e) => setForm((p) => ({ ...p, openTime: e.target.value }))}
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-[#A0A5B8]">وقت الإغلاق</span>
              <input
                type="time"
                dir="ltr"
                required
                value={form.closeTime}
                onChange={(e) => setForm((p) => ({ ...p, closeTime: e.target.value }))}
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
              />
            </label>
          </div>
        </div>

        {/* Cooldown & Accuracy */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
          <label className="space-y-1 text-xs">
            <span className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              الحد الأدنى بين إشعارين (ساعة)
            </span>
            <input
              type="number"
              min={1}
              max={168}
              value={form.cooldownHours}
              onChange={(e) =>
                setForm((p) => ({ ...p, cooldownHours: Math.max(1, Math.min(168, Number(e.target.value) || 24)) }))
              }
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm tabular-nums"
            />
            <span className="block text-[10px] text-slate-500 dark:text-[#A0A5B8]">
              الافتراضي: 24 ساعة — يُفرض على مستوى قاعدة البيانات لمنع التكرار
            </span>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-bold">أقصى خطأ مقبول لدقة GPS (متر)</span>
            <input
              type="number"
              min={20}
              max={500}
              value={form.maxAccuracyMeters}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  maxAccuracyMeters: Math.max(20, Math.min(500, Number(e.target.value) || 150)),
                }))
              }
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm tabular-nums"
            />
            <span className="block text-[10px] text-slate-500 dark:text-[#A0A5B8]">
              يتم تجاهل قراءات الموقع الضعيفة لتقليل الإنذارات الخاطئة
            </span>
          </label>
        </div>

        {/* Editable Notification Message + Offer/Product link */}
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <BellRing className="w-4 h-4 text-[#D4AF37]" />
              محتوى إشعار الاقتراب (قابل للتعديل)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {GEOFENCE_MESSAGE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      notificationTitle: preset.title,
                      notificationBody: preset.body,
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#12141D] text-[10px] font-bold text-slate-600 dark:text-[#A0A5B8] hover:text-[#D4AF37] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            maxLength={120}
            required
            value={form.notificationTitle}
            onChange={(e) => setForm((p) => ({ ...p, notificationTitle: e.target.value }))}
            placeholder="عنوان الإشعار"
            className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
          />
          <textarea
            rows={2}
            maxLength={300}
            required
            value={form.notificationBody}
            onChange={(e) => setForm((p) => ({ ...p, notificationBody: e.target.value }))}
            placeholder="نص الإشعار"
            className="w-full rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 p-3 text-sm"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-[#A0A5B8]">
                ربط الإشعار بعرض نشط (اختياري)
              </span>
              <select
                value={form.linkedOfferId ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, linkedOfferId: e.target.value || undefined }))}
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs"
              >
                <option value="">— بدون عرض محدد —</option>
                {activeOffers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title} ({o.priceDzd.toLocaleString('en-US')} د.ج)
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="font-semibold text-slate-600 dark:text-[#A0A5B8]">
                أو ربط باسم عطر / منتج (اختياري)
              </span>
              <select
                value={form.linkedProductName ?? ''}
                onChange={(e) =>
                  setForm((p) => ({ ...p, linkedProductName: e.target.value || undefined }))
                }
                className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs"
              >
                <option value="">— بدون منتج محدد —</option>
                {products.map((prod) => (
                  <option key={prod.id} value={prod.name}>
                    {prod.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-6 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'جاري الحفظ...' : 'حفظ إعدادات Geofencing'}</span>
          </button>

          <button
            type="button"
            disabled={testing}
            onClick={() => void handleSendTest()}
            className="min-h-[44px] px-5 rounded-xl border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 hover:bg-[#D4AF37]/10"
          >
            {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>إرسال إشعار تجريبي</span>
          </button>
        </div>
      </form>

      {/* Event Logs & Monitoring */}
      <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">سجل أحداث Geofencing والتشخيص ({events.length})</h3>
          <button
            type="button"
            onClick={() => void loadData()}
            className="min-h-[34px] px-3 rounded-lg bg-slate-100 dark:bg-[#12141D] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>تحديث</span>
          </button>
        </div>

        {events.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-[#A0A5B8] text-center py-6">
            لا توجد أحداث مسجلة بعد. جرّب الضغط على «إرسال إشعار تجريبي».
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-72 overflow-y-auto">
            {events.map((ev) => {
              const meta = EVENT_LABELS[ev.type] ?? EVENT_LABELS.ERROR;
              const dateStr = ev.createdAt?.toDate
                ? ev.createdAt.toDate().toLocaleString('ar-DZ', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';
              return (
                <div key={ev.eventId} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${meta.cls}`}>
                        {meta.label}
                      </span>
                      <span className="font-bold truncate">{ev.customerName}</span>
                      {ev.distanceM !== undefined && (
                        <span className="text-[11px] text-[#D4AF37] tabular-nums">{ev.distanceM} م</span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-[#A0A5B8] truncate">
                      {ev.reason || ev.title}
                    </p>
                  </div>
                  {dateStr && (
                    <span className="text-[10px] text-slate-400 tabular-nums shrink-0">{dateStr}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
