import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  ImagePlus,
  Keyboard,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';

export type ScannerMode = 'qr' | 'barcode' | 'both';

interface CameraQrScannerProps {
  onScan: (decodedText: string) => void;
  title?: string;
  placeholder?: string;
  submitLabel?: string;
  scanMode?: ScannerMode;
  autoStart?: boolean;
  onClose?: () => void;
}

const QR_FORMATS = [Html5QrcodeSupportedFormats.QR_CODE];
const BARCODE_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.CODABAR,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.QR_CODE,
];

function getFormats(mode: ScannerMode) {
  return mode === 'qr' ? QR_FORMATS : BARCODE_FORMATS;
}

function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|Messenger|WhatsApp|Line|MicroMessenger|Snapchat|Twitter|Telegram|; wv\)/i.test(
    ua,
  );
}

export function CameraQrScanner({
  onScan,
  title = 'ماسح الكاميرا المباشر',
  placeholder = 'أدخل رمز بطاقة الزبون أو الباركود يدوياً...',
  submitLabel = 'تحقّق',
  scanMode = 'both',
  autoStart = false,
  onClose,
}: CameraQrScannerProps) {
  const uniqueId = useId().replace(/:/g, '_');
  const containerId = `dose_qr_${uniqueId}`;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startingRef = useRef(false);
  const lastScannedRef = useRef<{ value: string; time: number }>({ value: '', time: 0 });
  const mountedRef = useRef(true);

  const [isScanning, setIsScanning] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [manualValue, setManualValue] = useState('');
  const [starting, setStarting] = useState(false);
  const [scanningFile, setScanningFile] = useState(false);

  const inApp = isInAppBrowser();

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    if (!inst) {
      if (mountedRef.current) setIsScanning(false);
      return;
    }
    try {
      if (inst.isScanning) {
        await inst.stop();
      }
    } catch {
      // Ignore stop errors when stream already ended
    }
    try {
      inst.clear();
    } catch {
      // Ignore clear errors
    }
    if (mountedRef.current) {
      setIsScanning(false);
    }
  }, []);

  const handleDecoded = useCallback(
    (decodedText: string) => {
      const cleaned = decodedText.trim();
      if (!cleaned) return;
      const now = Date.now();
      if (
        lastScannedRef.current.value === cleaned &&
        now - lastScannedRef.current.time < 2000
      ) {
        return;
      }
      lastScannedRef.current = { value: cleaned, time: now };
      if (navigator.vibrate) {
        try {
          navigator.vibrate(40);
        } catch {
          // Ignore vibration restrictions
        }
      }
      void stopCamera().then(() => {
        onScan(cleaned);
      });
    },
    [onScan, stopCamera],
  );

  const startCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      if (startingRef.current) return;
      startingRef.current = true;
      setErrorMsg(null);
      setPermissionDenied(false);
      setStarting(true);

      try {
        await stopCamera();

        if (!window.isSecureContext && window.location.hostname !== 'localhost') {
          setErrorMsg('يتطلب تشغيل الكاميرا اتصالاً آمناً عبر HTTPS.');
          return;
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setErrorMsg(
            inApp
              ? 'هذا المتصفح المدمج لا يدعم الكاميرا المباشرة. استخدم زر «التقاط صورة بالكاميرا» أدناه أو افتح الرابط في Chrome / Safari.'
              : 'المتصفح لا يدعم الوصول المباشر إلى الكاميرا. استخدم زر «التقاط صورة بالكاميرا» أو الإدخال اليدوي أدناه.',
          );
          return;
        }

        // Wait one animation frame so the container has measurable dimensions
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

        // Check permission status if supported (non-blocking)
        if (navigator.permissions && navigator.permissions.query) {
          try {
            const status = await navigator.permissions.query({
              name: 'camera' as PermissionName,
            });
            if (status.state === 'denied') {
              setPermissionDenied(true);
              setErrorMsg(
                'صلاحية الكاميرا مرفوضة في إعدادات المتصفح أو الهاتف. اسمح بالكاميرا أو استخدم زر «التقاط صورة بالكاميرا» أدناه.',
              );
              return;
            }
          } catch {
            // Safari/older browsers don't support camera permission query
          }
        }

        const html5Qr = new Html5Qrcode(containerId, {
          formatsToSupport: getFormats(scanMode),
          verbose: false,
        });
        scannerRef.current = html5Qr;

        const scanConfig = {
          fps: 12,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            if (scanMode === 'barcode') {
              const w = Math.max(180, Math.min(300, Math.floor(viewfinderWidth * 0.85)));
              const h = Math.max(96, Math.min(150, Math.floor(viewfinderHeight * 0.45)));
              return { width: w, height: h };
            }
            const side = Math.max(
              180,
              Math.min(260, Math.floor(Math.min(viewfinderWidth, viewfinderHeight) * 0.72)),
            );
            return { width: side, height: side };
          },
        };

        try {
          await html5Qr.start(
            { facingMode: mode },
            scanConfig,
            handleDecoded,
            () => {
              // Silent frame decode miss
            },
          );
        } catch (primaryErr) {
          // Retry with explicit camera ID from enumerateDevices (helps Android devices that reject facingMode constraints)
          const pName = (primaryErr as { name?: string })?.name ?? '';
          const pMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
          if (/notallowed|permissiondenied|permission/i.test(`${pName} ${pMsg}`)) {
            throw primaryErr;
          }

          const cameras = await Html5Qrcode.getCameras();
          if (!cameras || cameras.length === 0) {
            throw primaryErr;
          }
          const preferred =
            mode === 'environment'
              ? cameras.find((c) => /back|rear|environment|خلف/i.test(c.label)) ??
                cameras[cameras.length - 1]
              : cameras.find((c) => /front|user|selfie|أمام/i.test(c.label)) ?? cameras[0];

          await html5Qr.start(
            preferred.id,
            scanConfig,
            handleDecoded,
            () => {
              // Silent frame decode miss
            },
          );
        }

        if (mountedRef.current) {
          setIsScanning(true);
          setFacingMode(mode);
        }
      } catch (err) {
        const name = (err as { name?: string })?.name ?? '';
        const message = err instanceof Error ? err.message : String(err);
        const combined = `${name} ${message}`;

        if (/notallowed|permissiondenied|permission|denied/i.test(combined)) {
          setPermissionDenied(true);
          setErrorMsg(
            inApp
              ? 'المتصفح المدمج منع الكاميرا المباشرة. اضغط «التقاط صورة بالكاميرا» أدناه أو افتح التطبيق في Chrome / Safari.'
              : 'تم رفض إذن الكاميرا. اسمح بالكاميرا من إعدادات المتصفح/التطبيق، أو استخدم زر «التقاط صورة بالكاميرا» أدناه كحل فوري.',
          );
        } else if (/notreadable|trackstart|in use|busy/i.test(combined)) {
          setErrorMsg(
            'الكاميرا مستخدمة حالياً من تطبيق آخر. أغلق التطبيقات الأخرى وحاول مجدداً، أو استخدم «التقاط صورة بالكاميرا».',
          );
        } else if (/notfound|no camera|requested device not found/i.test(combined)) {
          setErrorMsg(
            'لم يتم العثور على كاميرا متاحة على هذا الجهاز. استخدم «التقاط صورة بالكاميرا» أو الإدخال اليدوي.',
          );
        } else {
          setErrorMsg(
            'تعذّر تشغيل البث المباشر للكاميرا. يمكنك استخدام «التقاط صورة بالكاميرا» أو الإدخال اليدوي أدناه.',
          );
        }
        await stopCamera();
      } finally {
        startingRef.current = false;
        if (mountedRef.current) {
          setStarting(false);
        }
      }
    },
    [containerId, facingMode, handleDecoded, inApp, scanMode, stopCamera],
  );

  useEffect(() => {
    mountedRef.current = true;
    if (autoStart) {
      void startCamera('environment');
    }
    return () => {
      mountedRef.current = false;
      void stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleCamera = () => {
    if (isScanning) {
      void stopCamera();
    } else {
      void startCamera(facingMode);
    }
  };

  const handleSwitchFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    void startCamera(next);
  };

  const handleFileCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setScanningFile(true);
    try {
      await stopCamera();
      const fileScanner = new Html5Qrcode(containerId, {
        formatsToSupport: getFormats(scanMode),
        verbose: false,
      });
      const decoded = await fileScanner.scanFile(file, false);
      try {
        fileScanner.clear();
      } catch {
        // Ignore clear errors
      }
      handleDecoded(decoded);
    } catch {
      setErrorMsg(
        scanMode === 'barcode'
          ? 'لم يتم العثور على باركود واضح في الصورة. تأكد من وضوح الخطوط والإضاءة أو أدخله يدوياً.'
          : 'لم يتم العثور على رمز QR أو باركود واضح في الصورة. حاول الاقتراب أكثر أو أدخل الرمز يدوياً.',
      );
    } finally {
      if (mountedRef.current) {
        setScanningFile(false);
      }
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualValue.trim();
    if (!cleaned) return;
    setManualValue('');
    void stopCamera().then(() => {
      onScan(cleaned);
    });
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Camera className="w-5 h-5 text-[#D4AF37]" />
          <h3 className="text-base font-bold text-slate-900 dark:text-[#F8F9FA]">{title}</h3>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={() => {
              void stopCamera();
              onClose();
            }}
            className="text-xs font-semibold text-slate-500 dark:text-[#A0A5B8] hover:text-slate-900 dark:hover:text-white px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 cursor-pointer min-h-[36px]"
          >
            إغلاق
          </button>
        )}
      </div>

      {/* Hidden native camera photo capture fallback (works even if live getUserMedia is blocked) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => void handleFileCapture(e)}
        className="hidden"
      />

      {/* Camera viewport */}
      <div className="relative rounded-2xl overflow-hidden bg-[#12141D] min-h-[250px] flex items-center justify-center border border-[#D4AF37]/30">
        <div id={containerId} className="w-full" />

        {!isScanning && !starting && !scanningFile && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center space-y-3 bg-[#12141D]">
            <CameraOff className="w-9 h-9 text-[#D4AF37]/70" />
            <p className="text-xs text-[#A0A5B8] max-w-xs leading-relaxed">
              تُطلب صلاحية الكاميرا فقط عند الضغط على تشغيل الماسح، أو يمكنك التقاط صورة مباشرة للرمز.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 w-full max-w-xs">
              <button
                type="button"
                onClick={() => void startCamera('environment')}
                className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold hover:bg-[#c5a02d] transition-colors cursor-pointer min-h-[44px]"
              >
                <Camera className="w-4 h-4" />
                <span>تشغيل الكاميرا</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-bold hover:bg-[#D4AF37]/10 transition-colors cursor-pointer min-h-[44px]"
              >
                <ImagePlus className="w-4 h-4" />
                <span>التقاط صورة</span>
              </button>
            </div>
          </div>
        )}

        {(starting || scanningFile) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#12141D]/90 text-[#F8F9FA]">
            <RefreshCw className="w-7 h-7 text-[#D4AF37] animate-spin" />
            <span className="text-xs">
              {scanningFile ? 'جاري قراءة الرمز من الصورة...' : 'جاري تهيئة الكاميرا...'}
            </span>
          </div>
        )}

        {isScanning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className={`rounded-2xl border-2 border-[#D4AF37] shadow-[0_0_0_9999px_rgba(18,20,29,0.35)] ${
                scanMode === 'barcode' ? 'w-64 h-28' : 'w-56 h-56'
              }`}
            />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 space-y-2.5 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p>{errorMsg}</p>
              {permissionDenied && (
                <p className="mt-1 opacity-90">
                  في Chrome Android: أيقونة الإعدادات بجانب العنوان ← الأذونات ← الكاميرا ← سماح.
                  في iPhone Safari: الإعدادات ← Safari ← الكاميرا ← سماح.
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-800 dark:text-amber-200 font-bold cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            <span>التقاط صورة للرمز بالكاميرا (بديل فوري)</span>
          </button>
        </div>
      )}

      {/* Controls */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleToggleCamera}
          className={`min-h-[44px] sm:flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            isScanning
              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30'
              : 'bg-[#D4AF37] text-[#12141D]'
          }`}
        >
          {isScanning ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
          <span>{isScanning ? 'إيقاف الكاميرا' : 'تشغيل الكاميرا'}</span>
        </button>

        <button
          type="button"
          onClick={handleSwitchFacing}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-slate-700 dark:text-[#F8F9FA] text-xs font-semibold hover:border-[#D4AF37]/60 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-[#D4AF37]" />
          <span>{facingMode === 'environment' ? 'الأمامية' : 'الخلفية'}</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-slate-700 dark:text-[#F8F9FA] text-xs font-semibold hover:border-[#D4AF37]/60 cursor-pointer"
        >
          <ImagePlus className="w-4 h-4 text-[#D4AF37]" />
          <span>مسح من صورة</span>
        </button>
      </div>

      {/* Manual fallback */}
      <form
        onSubmit={handleManualSubmit}
        className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2"
      >
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
          <Keyboard className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>إدخال الرمز يدوياً (بديل آمن)</span>
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            dir="ltr"
            value={manualValue}
            onChange={(e) => setManualValue(e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 py-2 text-xs text-slate-900 dark:text-[#F8F9FA] placeholder:text-slate-400 focus:outline-none focus:border-[#D4AF37] font-mono"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-[#202434] border border-white/10 text-white dark:text-[#D4AF37] text-xs font-bold hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
