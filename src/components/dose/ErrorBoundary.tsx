import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع أثناء عرض الصفحة.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('DOSE ErrorBoundary:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendly = this.state.message;
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
      if (parsed.error) {
        friendly = `تعذّر إتمام الطلب (${parsed.path ?? 'Firestore'}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#12141D] p-6">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-[#F8F9FA]">
            تعذّر تحميل هذه الواجهة
          </h2>
          <p className="text-xs text-slate-600 dark:text-[#A0A5B8] leading-relaxed break-words">
            {friendly}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      </div>
    );
  }
}
