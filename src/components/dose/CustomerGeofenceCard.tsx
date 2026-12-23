import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BellOff,
  BellRing,
  CheckCircle2,
  Loader2,
  MapPin,
  Radar,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  commitGeofenceEntryNotificationAtomic,
  getCustomerGeofenceState,
  getGeofenceSettings,
  listCustomerDevices,
  logGeofenceSkippedEvent,
  registerCustomerDevice,
  removeCustomerDevice,
  tryGetFcmPushToken,
  updateCustomerGeofenceConsent,
} from '../../lib/doseService';
import {
  calculateDistanceMeters,
  detectDeviceInfo,
  getOrCreateLocalDeviceId,
  isAccuracyAcceptable,
  isCooldownElapsed,
  isStoreOpenNow,
  showLocalBrowserNotification,
} from '../../lib/geofence';
import type {
  CustomerCardDoc,
  CustomerDeviceDoc,
  GeofenceSettingsDoc,
  UserProfile,
} from '../../types/dose';

interface CustomerGeofenceCardProps {
  storeId: string;
  storeName: string;
  profile: UserProfile;
  card: CustomerCardDoc;
  compact?: boolean;
  onCardUpdated: (partial: Partial<CustomerCardDoc>) => void;
}

type MonitorStatus =
  | 'OFF'
  | 'DISABLED_BY_STORE'
  | 'WATCHING'
  | 'INSIDE'
  | 'OUTSIDE'
  | 'CLOSED'
  | 'DENIED'
  | 'UNSUPPORTED'
  | 'OFFLINE'
  | 'LOW_ACCURACY';

export function CustomerGeofenceCard({
  storeId,
  storeName,
  profile,
  card,
  compact = false,
  onCardUpdated,
}: CustomerGeofenceCardProps) {
  const [settings, setSettings] = useState<GeofenceSettingsDoc | null>(null);
  const [devices, setDevices] = useState<CustomerDeviceDoc[]>([]);
  const [locationConsent, setLocationConsent] = useState<boolean>(
    Boolean(card.geofenceLocationConsent),
  );
  const [marketingEnabled, setMarketingEnabled] = useState<boolean>(
    card.marketingNotificationsEnabled ?? true,
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<MonitorStatus>('OFF');
  const [distanceM, setDistanceM] = useState<number | null>(null);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showExplainModal, setShowExplainModal] = useState(false);

  const wasInsideRef = useRef<boolean>(false);
  const lastCheckTsRef = useRef<number>(0);
  const lastSkippedLogRef = useRef<number>(0);
  const currentDeviceId = getOrCreateLocalDeviceId();

  useEffect(() => {
    setLocationConsent(Boolean(card.geofenceLocationConsent));
    setMarketingEnabled(card.marketingNotificationsEnabled ?? true);
  }, [card.geofenceLocationConsent, card.marketingNotificationsEnabled]);

  const loadConfigAndDevices = useCallback(async () => {
    const [cfg, devs] = await Promise.all([
      getGeofenceSettings(storeId),
      listCustomerDevices(storeId, profile.uid),
    ]);
    setSettings(cfg);
    setDevices(devs);
  }, [storeId, profile.uid]);

  useEffect(() => {
    void loadConfigAndDevices();
  }, [loadConfigAndDevices]);

  const syncCurrentDevice = useCallback(
    async (pushEnabled: boolean) => {
      const info = detectDeviceInfo();
      const permissionState: CustomerDeviceDoc['permissionState'] =
        typeof window === 'undefined' || !('Notification' in window)
          ? 'unsupported'
          : Notification.permission;
      const pushToken =
        pushEnabled && permissionState === 'granted' ? await tryGetFcmPushToken() : undefined;
      await registerCustomerDevice({
        storeId,
        customerUid: profile.uid,
        deviceId: currentDeviceId,
        deviceLabel: info.label,
        platform: info.platform,
        pushEnabled,
        permissionState,
        pushToken,
      });
      const next = await listCustomerDevices(storeId, profile.uid);
      setDevices(next);
    },
    [storeId, profile.uid, currentDeviceId],
  );

  const evaluatePosition = useCallback(
    async (pos: GeolocationPosition, isManual = false) => {
      if (!settings || !settings.enabled || !settings.marketingNotificationsEnabled) {
        setStatus('DISABLED_BY_STORE');
        return;
      }
      if (!navigator.onLine) {
        setStatus('OFFLINE');
        return;
      }

      const now = Date.now();
      // Battery-friendly throttling for automatic watcher updates (at most once every 30s)
      if (!isManual && now - lastCheckTsRef.current < 30000) return;
      lastCheckTsRef.current = now;

      const dist = calculateDistanceMeters(
        pos.coords.latitude,
        pos.coords.longitude,
        settings.latitude,
        settings.longitude,
      );
      const acc = Math.round(pos.coords.accuracy || 0);
      setDistanceM(dist);
      setAccuracyM(acc);

      if (!isAccuracyAcceptable(acc, settings.maxAccuracyMeters)) {
        setStatus('LOW_ACCURACY');
        if (isManual || now - lastSkippedLogRef.current > 10 * 60 * 1000) {
          lastSkippedLogRef.current = now;
          void logGeofenceSkippedEvent({
            storeId,
            customerUid: profile.uid,
            customerName: profile.fullName,
            type: 'SKIPPED_ACCURACY',
            title: settings.notificationTitle,
            body: settings.notificationBody,
            distanceM: dist,
            accuracyM: acc,
            reason: `دقة GPS ضعيفة (±${acc}م > الحد ${settings.maxAccuracyMeters}م)`,
          });
        }
        return;
      }

      const inside = dist <= settings.radiusMeters;
      const enteredRegion = inside && !wasInsideRef.current;
      wasInsideRef.current = inside;

      if (!inside) {
        // Exit or outside region: NEVER trigger marketing notification
        setStatus('OUTSIDE');
        if (isManual) {
          setFeedback(`أنت خارج نطاق المحل حالياً (${dist} م / النطاق ${settings.radiusMeters} م).`);
        }
        return;
      }

      if (!isStoreOpenNow(settings)) {
        setStatus('CLOSED');
        if (isManual || enteredRegion) {
          void logGeofenceSkippedEvent({
            storeId,
            customerUid: profile.uid,
            customerName: profile.fullName,
            type: 'SKIPPED_CLOSED',
            title: settings.notificationTitle,
            body: settings.notificationBody,
            distanceM: dist,
            accuracyM: acc,
            reason: 'الزبون داخل النطاق لكن المحل خارج أوقات العمل',
          });
        }
        if (isManual) {
          setFeedback('أنت داخل النطاق، لكن المحل مغلق حالياً حسب أوقات العمل.');
        }
        return;
      }

      setStatus('INSIDE');

      // Only trigger on region entry (or explicit manual check)
      if (!enteredRegion && !isManual) return;

      const state = await getCustomerGeofenceState(storeId, profile.uid);
      const lastSentMs = state?.lastSentAt?.toMillis() ?? 0;
      if (!isCooldownElapsed(lastSentMs, settings.cooldownHours)) {
        if (isManual) {
          setFeedback(
            `أنت داخل النطاق (${dist} م). تم تخطي الإشعار لعدم مرور ${settings.cooldownHours} ساعة منذ آخر إشعار.`,
          );
          void logGeofenceSkippedEvent({
            storeId,
            customerUid: profile.uid,
            customerName: profile.fullName,
            type: 'SKIPPED_COOLDOWN',
            title: settings.notificationTitle,
            body: settings.notificationBody,
            distanceM: dist,
            accuracyM: acc,
            reason: `تخطي لمنع التكرار (أقل من ${settings.cooldownHours} ساعة)`,
          });
        }
        return;
      }

      const result = await commitGeofenceEntryNotificationAtomic({
        storeId,
        customerUid: profile.uid,
        customerName: profile.fullName,
        settings,
        distanceM: dist,
        accuracyM: acc,
      });

      if (result.sent) {
        await showLocalBrowserNotification(
          settings.notificationTitle,
          settings.notificationBody,
          `dose_gf_${storeId}`,
        );
        setFeedback(`وصلت إلى نطاق ${storeName}! تم تسجيل إشعار ترحيبي خاص بك.`);
      } else if (result.reason === 'COOLDOWN' && isManual) {
        setFeedback(`تم تخطي الإشعار لعدم انقضاء الفاصل الزمني (${settings.cooldownHours} ساعة).`);
      }
    },
    [settings, storeId, profile.uid, profile.fullName, storeName],
  );

  // Foreground-only watcher (battery-friendly, NEVER runs unless explicitly consented)
  useEffect(() => {
    if (!locationConsent || !marketingEnabled) {
      setStatus('OFF');
      wasInsideRef.current = false;
      return;
    }
    if (!settings || !settings.enabled || !settings.marketingNotificationsEnabled) {
      setStatus('DISABLED_BY_STORE');
      return;
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatus('UNSUPPORTED');
      return;
    }
    if (!navigator.onLine) {
      setStatus('OFFLINE');
      return;
    }

    setStatus('WATCHING');
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        void evaluatePosition(pos, false);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus('DENIED');
          setFeedback('تم رفض صلاحية الموقع من المتصفح. يمكنك إعادة تفعيلها من إعدادات المتصفح.');
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 60000,
      },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [locationConsent, marketingEnabled, settings, evaluatePosition]);

  const handleEnableConsent = async () => {
    setShowExplainModal(false);
    setBusy(true);
    setFeedback(null);
    try {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => undefined);
      }

      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setStatus('UNSUPPORTED');
        setFeedback('هذا المتصفح لا يدعم تحديد الموقع الجغرافي.');
        return;
      }

      // Request foreground location explicitly in direct response to user click
      await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 30000,
        });
      }).then(async (pos) => {
        await updateCustomerGeofenceConsent({
          storeId,
          customerUid: profile.uid,
          locationConsent: true,
          marketingEnabled: true,
        });
        setLocationConsent(true);
        setMarketingEnabled(true);
        onCardUpdated({
          geofenceLocationConsent: true,
          marketingNotificationsEnabled: true,
        });
        await syncCurrentDevice(true);
        await evaluatePosition(pos, true);
      });
    } catch (err) {
      const geoErr = err as GeolocationPositionError | undefined;
      if (geoErr && typeof geoErr.code === 'number' && geoErr.code === 1) {
        setStatus('DENIED');
        setFeedback('لم يتم منح صلاحية الموقع. يمكنك المحاولة لاحقاً أو تفعيلها من إعدادات المتصفح.');
      } else {
        setFeedback('تعذّر التحقق من الموقع حالياً. تأكد من تفعيل GPS واتصال الإنترنت.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeConsent = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await updateCustomerGeofenceConsent({
        storeId,
        customerUid: profile.uid,
        locationConsent: false,
        marketingEnabled: false,
      });
      setLocationConsent(false);
      setMarketingEnabled(false);
      setDistanceM(null);
      setAccuracyM(null);
      setStatus('OFF');
      wasInsideRef.current = false;
      onCardUpdated({
        geofenceLocationConsent: false,
        marketingNotificationsEnabled: false,
      });
      await syncCurrentDevice(false);
      setFeedback('تم إلغاء موافقة الموقع وإيقاف الإشعارات التسويقية بنجاح.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMarketing = async () => {
    const next = !marketingEnabled;
    setBusy(true);
    try {
      await updateCustomerGeofenceConsent({
        storeId,
        customerUid: profile.uid,
        locationConsent,
        marketingEnabled: next,
      });
      setMarketingEnabled(next);
      onCardUpdated({ marketingNotificationsEnabled: next });
      await syncCurrentDevice(next && locationConsent);
      setFeedback(
        next ? 'تم تفعيل الإشعارات التسويقية.' : 'تم إيقاف الإشعارات التسويقية مؤقتاً.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleManualCheck = () => {
    if (!('geolocation' in navigator)) return;
    setBusy(true);
    setFeedback(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void evaluatePosition(pos, true).finally(() => setBusy(false));
      },
      () => {
        setBusy(false);
        setStatus('DENIED');
        setFeedback('تعذّر جلب الموقع. تأكد من السماح بالصلاحية وتفعيل GPS.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const handleRemoveDevice = async (deviceId: string) => {
    await removeCustomerDevice(storeId, profile.uid, deviceId);
    setDevices((prev) => prev.filter((d) => d.deviceId !== deviceId));
  };

  const statusBadge: Record<MonitorStatus, { label: string; cls: string }> = {
    OFF: { label: 'غير مفعّل', cls: 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-[#A0A5B8]' },
    DISABLED_BY_STORE: { label: 'متوقف من المحل', cls: 'bg-slate-200 dark:bg-white/10 text-slate-500' },
    WATCHING: { label: 'قيد المراقبة (الواجهة)', cls: 'bg-[#D4AF37]/15 text-[#D4AF37]' },
    INSIDE: { label: 'داخل نطاق المحل', cls: 'bg-emerald-500/15 text-emerald-500' },
    OUTSIDE: { label: 'خارج النطاق', cls: 'bg-sky-500/15 text-sky-500' },
    CLOSED: { label: 'المحل مغلق حالياً', cls: 'bg-amber-500/15 text-amber-500' },
    DENIED: { label: 'تم رفض الإذن', cls: 'bg-rose-500/15 text-rose-500' },
    UNSUPPORTED: { label: 'غير مدعوم', cls: 'bg-slate-200 dark:bg-white/10 text-slate-500' },
    OFFLINE: { label: 'غير متصل', cls: 'bg-amber-500/15 text-amber-500' },
    LOW_ACCURACY: { label: 'دقة GPS ضعيفة', cls: 'bg-orange-500/15 text-orange-500' },
  };

  const badge = statusBadge[status];

  // Compact mode runs the foreground watcher silently on the CARD tab while showing a slim status row
  if (compact) {
    if (!settings?.enabled || !settings.marketingNotificationsEnabled) return null;
    if (locationConsent && marketingEnabled) {
      return (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
            <Radar className="w-4 h-4 shrink-0" />
            <span>
              إشعارات القرب من المحل مفعّلة ({badge.label}
              {distanceM !== null ? ` · ${distanceM} م` : ''})
            </span>
          </span>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold">إشعارات القرب من {storeName}</h2>
            <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
              استلم تنبيهات بالعروض عند اقترابك من المحل أثناء فتح التطبيق (لا نحفظ سجل تحركاتك)
            </p>
          </div>
        </div>
        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${badge.cls}`}>
          {badge.label}
        </span>
      </div>

      {/* Clear reason banner */}
      <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/10 p-3.5 flex items-start gap-2.5 text-[11px] text-slate-600 dark:text-[#A0A5B8] leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
        <p>
          نطلب صلاحية الموقع <strong>أثناء استخدام التطبيق فقط</strong> للتحقق من اقترابك من نطاق المحل
          ({settings?.radiusMeters ?? 500} م) وإرسال عرض ترحيبي مرة واحدة كل {settings?.cooldownHours ?? 24} ساعة
          على الأكثر. يمكنك إلغاء الموافقة في أي وقت.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 px-3.5 py-2.5 text-xs font-semibold">
          {feedback}
        </div>
      )}

      {!locationConsent ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => setShowExplainModal(true)}
            className="min-h-[42px] px-5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellRing className="w-4 h-4" />}
            <span>تفعيل إشعارات القرب من المحل</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {distanceM !== null && (
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-[#12141D] p-2.5">
                <p className="font-bold text-[#D4AF37] tabular-nums">{distanceM} م</p>
                <p className="text-[10px] text-slate-500">المسافة عن المحل</p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-[#12141D] p-2.5">
                <p className="font-bold tabular-nums">±{accuracyM ?? 0} م</p>
                <p className="text-[10px] text-slate-500">دقة الإشارة (GPS)</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleToggleMarketing()}
              className="min-h-[38px] px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {marketingEnabled ? (
                <>
                  <BellOff className="w-3.5 h-3.5 text-amber-500" />
                  <span>إيقاف الإشعارات التسويقية</span>
                </>
              ) : (
                <>
                  <BellRing className="w-3.5 h-3.5 text-emerald-500" />
                  <span>إعادة تفعيل الإشعارات</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleManualCheck}
              className="min-h-[38px] px-4 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Radar className="w-3.5 h-3.5" />
              <span>فحص المسافة الآن</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRevokeConsent()}
              className="min-h-[38px] px-4 rounded-xl bg-rose-500/10 text-rose-500 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>إلغاء الموافقة</span>
            </button>
          </div>
        </div>
      )}

      {/* Multi-device registered push tokens */}
      <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
        <p className="text-xs font-bold flex items-center gap-1.5">
          <Smartphone className="w-4 h-4 text-[#D4AF37]" />
          <span>الأجهزة المسجّلة لاستلام الإشعارات ({devices.length})</span>
        </p>
        {devices.length === 0 ? (
          <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
            سيُسجَّل هذا الجهاز تلقائياً عند تفعيل إشعارات القرب، مع دعم تسجيل أكثر من جهاز لحسابك.
          </p>
        ) : (
          <div className="space-y-1.5">
            {devices.map((dev) => (
              <div
                key={dev.deviceId}
                className="rounded-xl bg-slate-50 dark:bg-[#12141D] px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold truncate">
                    {dev.deviceLabel}{' '}
                    {dev.deviceId === currentDeviceId && (
                      <span className="text-[10px] text-[#D4AF37]">(هذا الجهاز)</span>
                    )}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8]">
                    {dev.platform} ·{' '}
                    {dev.pushToken ? 'رمز FCM مسجّل' : 'إشعارات الويب المباشرة'} ·{' '}
                    {dev.permissionState === 'granted' ? 'مسموح' : dev.permissionState}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="إزالة الجهاز"
                  onClick={() => void handleRemoveDevice(dev.deviceId)}
                  className="min-w-[32px] min-h-[32px] rounded-lg text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explicit Contextual Consent Disclosure Modal */}
      {showExplainModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setShowExplainModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#191C28] border border-[#D4AF37]/40 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-[#D4AF37]">
              <MapPin className="w-6 h-6" />
              <h3 className="text-base font-bold text-slate-900 dark:text-[#F8F9FA]">
                لماذا نطلب صلاحية الموقع؟
              </h3>
            </div>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-[#A0A5B8] leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>لإعلامك بالعروض والخصومات عندما تكون بالقرب من {storeName}.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>نستخدم الموقع أثناء فتح التطبيق فقط ولا نطلب التتبع الدائم في الخلفية.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>لا نقوم بتخزين سجل تحركاتك أو مشاركته، ويمكنك إلغاء الموافقة متى شئت.</span>
              </li>
            </ul>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleEnableConsent()}
                className="flex-1 min-h-[42px] rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer"
              >
                أوافق وفعّل الآن
              </button>
              <button
                type="button"
                onClick={() => setShowExplainModal(false)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
              >
                لاحقاً
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
