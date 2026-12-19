import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Keyboard, RefreshCw, ShieldAlert } from 'lucide-react';

interface CameraQrScannerProps {
  onScan: (decodedText: string) => void;
  title?: string;
  placeholder?: string;
  autoStart?: boolean;
  onClose?: () => void;
}

export function CameraQrScanner({
  onScan,
  title = 'ماسح الكاميرا المباشر',
  placeholder = 'أدخل رمز بطاقة الزبون أو الباركود يدوياً...',
  autoStart = false,
  onClose,
}: CameraQrScannerProps) {
  const uniqueId = useId().replace(/:/g, '_');
  const containerId = `dose_qr_${uniqueId}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ value: string; time: number }>({ value: '', time: 0 });
  const mountedRef = useRef(true);

  const [isScanning, setIsScanning] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [manualValue, setManualValue] = useState('');
  const [starting, setStarting] = useState(false);

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    if (!inst) return;
    try {
      if (inst.isScanning) {
        await inst.stop();
      }
      inst.clear();
    } catch {
      // Ignore stop errors when already stopped
    } finally {
      scannerRef.current = null;
      if (mountedRef.current) {
        setIsScanning(false);
      }
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      if (starting) return;
      setErrorMsg(null);
      setPermissionDenied(false);
      setStarting(true);

      try {
        await stopCamera();

        if (!window.isSecureContext && window.location.hostname !== 'localhost') {
          setErrorMsg('يتطلب تشغيل الكاميرا اتصالاً آمناً عبر HTTPS.');
          setStarting(false);
          return;
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setErrorMsg('المتصفح لا يدعم الوصول إلى الكاميرا على هذا الجهاز. يمكنك استخدام الإدخال اليدوي أدناه.');
          setStarting(false);
          return;
        }

        const html5Qr = new Html5Qrcode(containerId);
        scannerRef.current = html5Qr;

        await html5Qr.start(
          { facingMode: mode },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
            aspectRatio: 1,
          },
          (decodedText) => {
            const cleaned = decodedText.trim();
            if (!cleaned) return;
            const now = Date.now();
            if (
              lastScannedRef.current.value === cleaned &&
              now - lastScannedRef.current.time < 2500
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
          () => {
            // Silent frame decode miss
          },
        );

        if (mountedRef.current) {
          setIsScanning(true);
          setFacingMode(mode);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (/notallowed|permission|denied/i.test(message)) {
          setPermissionDenied(true);
          setErrorMsg('تم رفض إذن الكاميرا. يرجى السماح بالكاميرا من إعدادات المتصفح أو إدخال الرمز يدوياً.');
        } else if (/notfound|no camera|requested device not found/i.test(message)) {
          setErrorMsg('لم يتم العثور على كاميرا متاحة على هذا الجهاز.');
        } else {
          setErrorMsg('تعذّر تشغيل الكاميرا. يمكنك المحاولة مرة أخرى أو استخدام الإدخال اليدوي.');
        }
        await stopCamera();
      } finally {
        if (mountedRef.current) {
          setStarting(false);
        }
      }
    },
    [containerId, facingMode, onScan, starting, stopCamera],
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

      {/* Camera viewport */}
      <div className="relative rounded-2xl overflow-hidden bg-[#12141D] min-h-[260px] flex items-center justify-center border border-[#D4AF37]/30">
        <div id={containerId} className="w-full" />

        {!isScanning && !starting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#12141D]">
            <CameraOff className="w-10 h-10 text-[#D4AF37]/60" />
            <p className="text-xs text-[#A0A5B8] max-w-xs leading-relaxed">
              تُطلب صلاحية الكاميرا فقط عند الضغط على زر تشغيل الماسح.
            </p>
            <button
              type="button"
              onClick={() => void startCamera('environment')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold hover:bg-[#c5a02d] transition-colors cursor-pointer min-h-[44px]"
            >
              <Camera className="w-4 h-4" />
              <span>تشغيل الكاميرا</span>
            </button>
          </div>
        )}

        {starting && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#12141D]/90 text-[#F8F9FA]">
            <RefreshCw className="w-7 h-7 text-[#D4AF37] animate-spin" />
            <span className="text-xs">جاري تهيئة الكاميرا...</span>
          </div>
        )}

        {isScanning && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-56 h-56 rounded-2xl border-2 border-[#D4AF37] shadow-[0_0_0_9999px_rgba(18,20,29,0.35)]" />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p>{errorMsg}</p>
            {permissionDenied && (
              <p className="mt-1 opacity-90">
                في Chrome / Safari: اضغط أيقونة القفل بجانب العنوان ← الكاميرا ← سماح.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggleCamera}
          className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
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
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-slate-700 dark:text-[#F8F9FA] text-xs font-semibold hover:border-[#D4AF37]/60 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-[#D4AF37]" />
          <span>{facingMode === 'environment' ? 'الكاميرا الأمامية' : 'الكاميرا الخلفية'}</span>
        </button>
      </div>

      {/* Manual fallback */}
      <form onSubmit={handleManualSubmit} className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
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
            تحقّق
          </button>
        </div>
      </form>
    </div>
  );
}
