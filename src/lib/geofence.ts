import type { GeofenceRadiusM, GeofenceSettingsDoc } from '../types/dose';

export const GEOFENCE_RADIUS_OPTIONS: readonly GeofenceRadiusM[] = [
  100, 250, 500, 1000, 2000,
] as const;

export const DEFAULT_STORE_LAT = 36.7538;
export const DEFAULT_STORE_LNG = 3.0588;

export const DEFAULT_GEOFENCE_TITLE = '🌸 أنت قريب من عالم العطور!';
export const DEFAULT_GEOFENCE_BODY =
  '✨ رائحتك المفضلة تنتظرك! مرّ الآن واستمتع بأحدث عروضنا.';

export const GEOFENCE_MESSAGE_PRESETS: ReadonlyArray<{
  label: string;
  title: string;
  body: string;
}> = [
  {
    label: 'ترحيب عام',
    title: '🌸 أنت قريب من عالم العطور!',
    body: '✨ رائحتك المفضلة تنتظرك! مرّ الآن واستمتع بأحدث عروضنا.',
  },
  {
    label: 'تذكير بعرض',
    title: '✨ عرض خاص بالقرب منك!',
    body: 'أنت على بُعد خطوات من المحل. تفقّد العروض اليومية قبل انتهائها!',
  },
  {
    label: 'بطاقة الولاء 5+1',
    title: '🎁 خطوة أقرب لقارورتك المجانية!',
    body: 'أنت قريب من المحل الآن — مرّ لتعبئة عطرك المفضل وتجميع نقاطك.',
  },
];

export const WEEKDAY_LABELS_AR: ReadonlyArray<{ day: number; label: string; short: string }> = [
  { day: 0, label: 'الأحد', short: 'أحد' },
  { day: 1, label: 'الاثنين', short: 'إثن' },
  { day: 2, label: 'الثلاثاء', short: 'ثلا' },
  { day: 3, label: 'الأربعاء', short: 'أرب' },
  { day: 4, label: 'الخميس', short: 'خمي' },
  { day: 5, label: 'الجمعة', short: 'جمع' },
  { day: 6, label: 'السبت', short: 'سبت' },
];

export function createDefaultGeofenceSettings(
  storeId: string,
  updatedByUid = 'system',
): GeofenceSettingsDoc {
  return {
    storeId,
    enabled: false,
    marketingNotificationsEnabled: true,
    latitude: DEFAULT_STORE_LAT,
    longitude: DEFAULT_STORE_LNG,
    radiusMeters: 500,
    cooldownHours: 24,
    maxAccuracyMeters: 150,
    openDays: [0, 1, 2, 3, 4, 6],
    openTime: '09:00',
    closeTime: '21:00',
    notificationTitle: DEFAULT_GEOFENCE_TITLE,
    notificationBody: DEFAULT_GEOFENCE_BODY,
    updatedByUid,
  };
}

/**
 * Great-circle Haversine distance between two WGS-84 coordinates, in meters.
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * Checks whether the store is currently open based on merchant opening hours.
 * Handles overnight shifts (e.g., 18:00 -> 02:00) cleanly.
 */
export function isStoreOpenNow(
  settings: Pick<GeofenceSettingsDoc, 'openDays' | 'openTime' | 'closeTime'>,
  now: Date = new Date(),
): boolean {
  const day = now.getDay();
  const openMin = parseTimeToMinutes(settings.openTime);
  const closeMin = parseTimeToMinutes(settings.closeTime);
  if (openMin === null || closeMin === null) return false;

  const currentMin = now.getHours() * 60 + now.getMinutes();

  if (openMin <= closeMin) {
    return settings.openDays.includes(day) && currentMin >= openMin && currentMin <= closeMin;
  }

  // Overnight shift: e.g. 20:00 -> 02:00
  if (settings.openDays.includes(day) && currentMin >= openMin) return true;
  const prevDay = (day + 6) % 7;
  return settings.openDays.includes(prevDay) && currentMin <= closeMin;
}

export function isCooldownElapsed(
  lastSentMs: number | null | undefined,
  cooldownHours: number,
  nowMs: number = Date.now(),
): boolean {
  if (!lastSentMs || lastSentMs <= 0) return true;
  const safeHours = Math.max(1, Math.min(168, Number(cooldownHours) || 24));
  return nowMs - lastSentMs >= safeHours * 3600 * 1000;
}

export function isAccuracyAcceptable(
  accuracyMeters: number,
  maxAccuracyMeters: number,
): boolean {
  if (!Number.isFinite(accuracyMeters) || accuracyMeters <= 0) return false;
  const safeMax = Math.max(20, Math.min(500, Number(maxAccuracyMeters) || 150));
  return accuracyMeters <= safeMax;
}

/**
 * Persistent device identifier scoped to this browser/device installation.
 */
export function getOrCreateLocalDeviceId(): string {
  const key = 'dose_device_id';
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const raw = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    const clean = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    localStorage.setItem(key, clean);
    return clean;
  } catch {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function detectDeviceInfo(): { label: string; platform: 'WEB' | 'ANDROID' | 'IOS' } {
  if (typeof navigator === 'undefined') {
    return { label: 'متصفح ويب', platform: 'WEB' };
  }
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return { label: /iPad/i.test(ua) ? 'iPad (Web)' : 'iPhone (Web)', platform: 'IOS' };
  }
  if (/Android/i.test(ua)) {
    return { label: 'هاتف Android (Web)', platform: 'ANDROID' };
  }
  return { label: 'حاسوب / متصفح ويب', platform: 'WEB' };
}

/**
 * Shows a local Web Notification using the active Service Worker when possible.
 * Never throws if blocked or unsupported.
 */
export async function showLocalBrowserNotification(
  title: string,
  body: string,
  tag?: string,
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          dir: 'rtl',
          lang: 'ar',
          tag,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      dir: 'rtl',
      lang: 'ar',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}
