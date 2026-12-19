import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeDisplayProps {
  value: string;
  size?: number;
  label?: string;
}

export function QrCodeDisplay({ value, size = 220, label }: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setError(false);
    QRCode.toDataURL(value, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#12141D',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (error) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center p-4 text-center text-xs"
      >
        تعذّر إنشاء رمز QR
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-2xl bg-white/90 animate-pulse"
      />
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-2 rounded-2xl bg-white p-3.5 shadow-md">
      <img
        src={dataUrl}
        alt={label ?? 'بطاقة الولاء QR'}
        width={size}
        height={size}
        className="rounded-lg block"
      />
    </div>
  );
}
