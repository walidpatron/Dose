import { useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Briefcase,
  Check,
  Code2,
  Copy,
  KeyRound,
  Moon,
  Phone,
  ShieldCheck,
  Store,
  Sun,
  User,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { I18N } from '../../lib/i18n';
import {
  createCustomerProfile,
  registerWithPhoneAndPassword,
  sendAccountPasswordReset,
  signInWithGooglePopup,
  signInWithPhoneAndPassword,
  submitMerchantApplication,
} from '../../lib/doseService';
import type { AppLang, AppTheme, UserProfile } from '../../types/dose';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface AuthScreenProps {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  lang: AppLang;
  theme: AppTheme;
  onChangeLang: (lang: AppLang) => void;
  onChangeTheme: (theme: AppTheme) => void;
  onAuthenticated: () => Promise<void>;
  onSignOut: () => void;
  onOpenDevTools: () => void;
}

type RoleTab = 'CUSTOMER' | 'MERCHANT' | 'EMPLOYEE';
type AuthMode = 'LOGIN' | 'REGISTER' | 'RESET';

export function AuthScreen({
  firebaseUser,
  profile,
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onAuthenticated,
  onSignOut,
  onOpenDevTools,
}: AuthScreenProps) {
  const t = I18N[lang];
  const [roleTab, setRoleTab] = useState<RoleTab>('CUSTOMER');
  const [authMode, setAuthMode] = useState<AuthMode>('LOGIN');
  const [usePhoneForm, setUsePhoneForm] = useState(false);

  const [fullName, setFullName] = useState(firebaseUser?.displayName ?? '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetTarget, setResetTarget] = useState('');

  // Merchant application fields
  const [storeName, setStoreName] = useState('');
  const [address, setAddress] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [workingHours, setWorkingHours] = useState('09:00 - 21:00');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);
  const [copiedAppUrl, setCopiedAppUrl] = useState(false);

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const isInAppBrowser =
    typeof navigator !== 'undefined' &&
    /FBAN|FBAV|Instagram|Messenger|WhatsApp|Line|MicroMessenger|Snapchat|Twitter|Telegram|; wv\)/i.test(
      navigator.userAgent || '',
    );

  const translateAuthError = (err: unknown): { code: string; message: string } => {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/unauthorized-domain') {
      return {
        code,
        message: `هذا النطاق (${currentHost}) غير مضاف بعد إلى قائمة النطاقات المصرّح بها في Firebase Console. أضفه في: Authentication ← Settings ← Authorized domains.`,
      };
    }
    if (code === 'auth/popup-closed-by-user') {
      return { code, message: 'تم إغلاق نافذة تسجيل الدخول قبل الإكمال.' };
    }
    if (code === 'auth/popup-blocked') {
      return {
        code,
        message: 'قام المتصفح بحظر نافذة تسجيل الدخول. اسمح بالنوافذ المنبثقة (Pop-ups) لهذا الموقع أو افتحه في Chrome / Safari.',
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        code,
        message: 'الدخول برقم الهاتف وكلمة السر غير مفعّل بعد في Firebase Console. فعّل خيار Email/Password من: Authentication ← Sign-in method.',
      };
    }
    if (code === 'auth/missing-initial-state' || code === 'auth/web-storage-unsupported') {
      return {
        code,
        message:
          'متصفح الهاتف منع تخزين جلسة Google (فقدان الحالة الأولية). افتح رابط التطبيق مباشرة في متصفح Chrome أو Safari (وليس داخل متصفح تطبيق آخر)، وتأكد من السماح بملفات تعريف الارتباط (Cookies).',
      };
    }
    if (
      code === 'auth/internal-error' ||
      (err instanceof Error && err.message.includes('DB_TIMEOUT'))
    ) {
      return {
        code: 'auth/internal-error',
        message:
          'حدث بطء أو تعليق مؤقت في تخزين المتصفح (DB_TIMEOUT). أعد تحديث الصفحة أو أغلق التبويب وافتحه مجدداً ثم حاول تسجيل الدخول.',
      };
    }
    if (code === 'auth/network-request-failed') {
      return { code, message: 'تعذّر الاتصال بخوادم المصادقة. تحقق من الإنترنت وحاول مجدداً.' };
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return { code, message: 'رقم الهاتف أو كلمة المرور غير صحيحة.' };
    }
    if (code === 'auth/user-not-found') return { code, message: 'لا يوجد حساب مسجل بهذا الرقم.' };
    if (code === 'auth/email-already-in-use') return { code, message: 'رقم الهاتف مسجل بالفعل بحساب آخر.' };
    if (code === 'auth/weak-password') return { code, message: 'كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.' };
    if (code === 'auth/too-many-requests') {
      return { code, message: 'تم تجاوز عدد المحاولات المسموح به. انتظر قليلاً ثم أعد المحاولة.' };
    }
    return {
      code,
      message: err instanceof Error ? err.message : 'تعذّر إتمام المصادقة حالياً.',
    };
  };

  const clearAlerts = () => {
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessMsg(null);
  };

  const handleCopyHost = async () => {
    if (!currentHost) return;
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // Fallback ignored on restricted clipboard
    }
  };

  const handleCopyAppUrl = async () => {
    if (!currentUrl) return;
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedAppUrl(true);
      setTimeout(() => setCopiedAppUrl(false), 2000);
    } catch {
      // Fallback ignored on restricted clipboard
    }
  };

  const handleGoogleSignIn = async () => {
    clearAlerts();
    setLoading(true);
    try {
      await signInWithGooglePopup();
      await onAuthenticated();
    } catch (err) {
      const mapped = translateAuthError(err);
      setErrorCode(mapped.code);
      setErrorMsg(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    try {
      if (authMode === 'RESET') {
        if (!resetTarget.includes('@')) {
          setErrorMsg('استرجاع كلمة المرور عبر الرابط يعمل فقط مع البريد الإلكتروني الحقيقي.');
          setLoading(false);
          return;
        }
        await sendAccountPasswordReset(resetTarget);
        setSuccessMsg('تم إرسال رابط استرجاع كلمة المرور إلى بريدك الإلكتروني.');
      } else if (authMode === 'LOGIN') {
        await signInWithPhoneAndPassword(phone, password);
        await onAuthenticated();
      } else {
        if (roleTab === 'EMPLOYEE') {
          setErrorMsg('لا يمكن للموظف التسجيل ذاتياً. يجب أن يضيفه التاجر من لوحة التحكم ثم يسجل دخوله بالبريد المدعو.');
          setLoading(false);
          return;
        }
        await registerWithPhoneAndPassword(fullName, phone, password);
        await onAuthenticated();
      }
    } catch (err) {
      const mapped = translateAuthError(err);
      setErrorCode(mapped.code);
      setErrorMsg(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    clearAlerts();
    setLoading(true);
    try {
      if (roleTab === 'CUSTOMER') {
        await createCustomerProfile({
          uid: firebaseUser.uid,
          fullName: fullName.trim() || firebaseUser.displayName || 'زبون DOSE',
          email: firebaseUser.email ?? `u_${firebaseUser.uid}@dose.dz`,
          phoneNumber: phone.trim(),
          photoUrl: firebaseUser.photoURL ?? undefined,
          lang,
          theme,
        });
      } else if (roleTab === 'MERCHANT') {
        if (storeName.trim().length < 2) {
          setErrorMsg('يرجى إدخال اسم المحل (حرفين على الأقل).');
          setLoading(false);
          return;
        }
        if (phone.trim().length < 6) {
          setErrorMsg('يرجى إدخال رقم هاتف صحيح لصاحب المحل.');
          setLoading(false);
          return;
        }
        await submitMerchantApplication({
          uid: firebaseUser.uid,
          ownerName: fullName.trim() || firebaseUser.displayName || 'صاحب المحل',
          email: firebaseUser.email ?? `m_${firebaseUser.uid}@dose.dz`,
          phoneNumber: phone.trim(),
          storeName: storeName.trim(),
          address: address.trim(),
          whatsapp: whatsapp.trim() || phone.trim(),
          workingHours: workingHours.trim(),
          photoUrl: firebaseUser.photoURL ?? undefined,
          lang,
          theme,
        });
      }
      await onAuthenticated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذّر حفظ الحساب.');
    } finally {
      setLoading(false);
    }
  };

  // Status screen if already authenticated with non-active status
  if (profile && profile.accountStatus !== 'ACTIVE') {
    const isPending = profile.accountStatus === 'PENDING_APPROVAL';
    const isRejected = profile.accountStatus === 'REJECTED';
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#12141D] flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-7 text-center space-y-5 shadow-xl">
          <img
            src="/pwa-192x192.png"
            alt="DOSE"
            className="w-16 h-16 rounded-2xl mx-auto shadow-md"
          />
          <div className="space-y-2">
            <h1 className="font-serif text-2xl font-bold text-slate-900 dark:text-[#F8F9FA]">
              {isPending ? t.pendingTitle : isRejected ? t.rejectedTitle : t.suspendedTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#A0A5B8] leading-relaxed">
              {isPending ? t.pendingDesc : profile.rejectionReason || 'يرجى التواصل مع إدارة منصة DOSE.'}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-100 dark:bg-[#12141D] p-3.5 text-xs text-slate-600 dark:text-[#A0A5B8] space-y-1">
            <p>
              <strong className="text-slate-900 dark:text-[#F8F9FA]">الحساب:</strong> {profile.fullName}
            </p>
            <p dir="ltr">{profile.email}</p>
            <p className="text-[#D4AF37] font-bold">
              {isPending ? 'الحالة: PENDING_APPROVAL' : `الحالة: ${profile.accountStatus}`}
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => void onAuthenticated()}
              className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
            >
              تحديث حالة الطلب
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-white/15 text-slate-700 dark:text-[#F8F9FA] text-sm font-semibold cursor-pointer"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Signed in via Firebase Auth but no DOSE profile yet -> Complete role onboarding
  if (firebaseUser && !profile) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#12141D] flex flex-col items-center justify-center p-5">
        <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/pwa-192x192.png" alt="DOSE" className="w-11 h-11 rounded-xl" />
              <div>
                <h1 className="font-serif text-xl font-bold text-[#D4AF37]">DOSE</h1>
                <p className="text-xs text-slate-500 dark:text-[#A0A5B8]">إكمال إعداد الحساب</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="text-xs font-semibold text-slate-500 hover:text-rose-500 cursor-pointer"
            >
              {t.signOut}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'CUSTOMER', label: t.customer, icon: User },
                { id: 'MERCHANT', label: t.merchant, icon: Store },
                { id: 'EMPLOYEE', label: t.employee, icon: Briefcase },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setRoleTab(item.id);
                    clearAlerts();
                  }}
                  className={`min-h-[56px] rounded-2xl flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer ${
                    roleTab === item.id
                      ? 'bg-[#D4AF37] text-[#12141D]'
                      : 'bg-slate-100 dark:bg-[#12141D] text-slate-600 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {roleTab === 'EMPLOYEE' ? (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-2 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>حساب الموظف يُنشأ عبر دعوة التاجر فقط</span>
              </p>
              <p>
                لا يمكن إنشاء حساب موظف بشكل ذاتي. اطلب من صاحب المحل إضافة بريدك الإلكتروني ({firebaseUser.email}) من لوحة الموظفين، ثم اضغط تحديث.
              </p>
              <button
                type="button"
                onClick={() => void onAuthenticated()}
                className="mt-2 min-h-[40px] px-4 rounded-xl bg-[#D4AF37] text-[#12141D] font-bold cursor-pointer"
              >
                تحقّق من الدعوات
              </button>
            </div>
          ) : (
            <form onSubmit={handleCompleteOnboarding} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                  {roleTab === 'MERCHANT' ? 'اسم صاحب المحل' : 'الاسم الكامل'}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                  رقم الهاتف
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  required={roleTab === 'MERCHANT'}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+213 555 12 34 56"
                  className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              {roleTab === 'MERCHANT' && (
                <>
                  <div className="rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 p-3.5 text-xs text-slate-700 dark:text-[#F8F9FA] leading-relaxed">
                    سيتم إنشاء مساحة محل مستقلة بحالة <strong>قيد المراجعة (PENDING_APPROVAL)</strong> ولن تُفتح لوحة التاجر إلا بعد موافقة المشرف العام.
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                      اسم المحل
                    </label>
                    <input
                      type="text"
                      required
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="مثال: DOSE الجزائر العاصمة"
                      className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                        واتساب المحل
                      </label>
                      <input
                        type="tel"
                        dir="ltr"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                        أوقات العمل
                      </label>
                      <input
                        type="text"
                        value={workingHours}
                        onChange={(e) => setWorkingHours(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                      العنوان
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </>
              )}

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-xs text-rose-600 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold hover:bg-[#c5a02d] disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? 'جاري الإنشاء...'
                  : roleTab === 'MERCHANT'
                    ? 'إرسال طلب فتح محل (قيد المراجعة)'
                    : 'إنشاء حساب زبون وبطاقة ولاء'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // First Screen: Clean role selector + Auth
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#12141D] text-slate-900 dark:text-[#F8F9FA] flex flex-col">
      {/* Compact top bar */}
      <header className="px-5 py-4 flex items-center justify-between gap-4 max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <img src="/pwa-192x192.png" alt="DOSE" className="w-9 h-9 rounded-xl" />
          <span className="font-serif text-2xl font-bold text-[#D4AF37]">DOSE</span>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton compact label={t.installApp} />
          <div className="flex items-center rounded-xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-1">
            {(['ar', 'fr', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`px-2 py-1 text-[11px] font-bold rounded-lg cursor-pointer ${
                  lang === code
                    ? 'bg-[#D4AF37] text-[#12141D]'
                    : 'text-slate-600 dark:text-[#A0A5B8]'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onChangeTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={t.theme}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 flex items-center justify-center text-[#D4AF37] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-6">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Brand showcase column */}
          <div className="lg:col-span-6 hidden lg:flex relative rounded-3xl overflow-hidden border border-white/10 bg-[#191C28]">
            <img
              src="/src/assets/images/hero_oud_atelier_1796070276321.jpg"
              alt="DOSE"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#12141D] via-[#12141D]/55 to-transparent" />
            <div className="absolute bottom-8 right-8 left-8 space-y-3 text-[#F8F9FA]">
              <p className="text-xs font-bold text-[#D4AF37]">{t.brandTag}</p>
              <h1 className="font-serif text-4xl font-bold leading-tight [text-wrap:balance]">
                نظام الولاء 5+1 وإدارة محلات تعبئة العطور
              </h1>
              <p className="text-sm text-[#A0A5B8] leading-relaxed">
                بطاقة ولاء رقمية ثابتة برمز QR آمن، مسح مباشر بالكاميرا للموظفين، وموافقة إشرافية لكل محل جديد.
              </p>
              <div className="flex items-center gap-4 pt-2 text-xs text-[#F8F9FA]/85">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="w-4 h-4 text-[#D4AF37]" /> عزل تام لكل محل
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#D4AF37]" /> عمليات ذرية دون تكرار
                </span>
              </div>
            </div>
          </div>

          {/* Auth Card */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="space-y-1 text-center lg:text-start">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F8F9FA]">
                  مرحباً بك في DOSE
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#A0A5B8]">
                  اختر نوع حسابك ثم سجّل دخولك للمتابعة
                </p>
              </div>

              {/* Role selector */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'CUSTOMER', label: t.customer, icon: User },
                    { id: 'MERCHANT', label: t.merchant, icon: Store },
                    { id: 'EMPLOYEE', label: t.employee, icon: Briefcase },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setRoleTab(item.id);
                        clearAlerts();
                      }}
                      className={`min-h-[60px] rounded-2xl flex flex-col items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        roleTab === item.id
                          ? 'bg-[#D4AF37] text-[#12141D]'
                          : 'bg-slate-100 dark:bg-[#12141D] text-slate-600 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10 hover:border-[#D4AF37]/40'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="text-xs text-slate-600 dark:text-[#A0A5B8] bg-slate-50 dark:bg-[#12141D] rounded-2xl p-3.5 leading-relaxed">
                {roleTab === 'CUSTOMER' && 'سجّل للحصول على بطاقة ولاء رقمية 5+1 ورمز QR ثابت خاص بك في محلك.'}
                {roleTab === 'MERCHANT' && 'قدّم طلب فتح مساحة محل مستقلة. يبقى الحساب قيد المراجعة حتى موافقة المشرف العام.'}
                {roleTab === 'EMPLOYEE' && 'دخول مخصص لموظفي المحلات المدعوين من قِبل التاجر فقط. لا يمكن التسجيل ذاتياً.'}
              </div>

              {isInAppBrowser && (
                <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-800 dark:text-amber-200 space-y-2 leading-relaxed">
                  <p className="font-bold">
                    أنت تفتح التطبيق داخل متصفح مدمج (قد يسبب خطأ فقدان الحالة الأولية مع Google).
                  </p>
                  <p>
                    انسخ الرابط وافتحه مباشرة في <strong>Chrome</strong> أو <strong>Safari</strong> لتسجيل الدخول بدون مشاكل.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyAppUrl()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-[11px] font-bold cursor-pointer"
                  >
                    {copiedAppUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAppUrl ? 'تم نسخ الرابط' : 'نسخ رابط التطبيق'}</span>
                  </button>
                </div>
              )}

              {/* Primary Google Sign-In */}
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleGoogleSignIn()}
                className="w-full min-h-[50px] inline-flex items-center justify-center gap-3 rounded-2xl bg-[#D4AF37] text-[#12141D] text-sm font-bold hover:bg-[#c5a02d] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-white text-[#12141D] flex items-center justify-center text-xs font-extrabold">
                  G
                </span>
                <span>{loading ? 'جاري الاتصال...' : t.signInGoogle}</span>
              </button>

              {/* Toggle Phone + Password option */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setUsePhoneForm((v) => !v);
                    clearAlerts();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-[#A0A5B8] hover:text-[#D4AF37] cursor-pointer min-h-[36px]"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>
                    {usePhoneForm ? 'إخفاء خيار رقم الهاتف' : 'أو الدخول عبر رقم الهاتف وكلمة المرور'}
                  </span>
                </button>
              </div>

              {usePhoneForm && (
                <form
                  onSubmit={handlePhoneAuth}
                  className="space-y-3 pt-3 border-t border-slate-200 dark:border-white/10"
                >
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-[#12141D] rounded-xl text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('LOGIN');
                        clearAlerts();
                      }}
                      className={`py-2 rounded-lg cursor-pointer ${
                        authMode === 'LOGIN'
                          ? 'bg-white dark:bg-[#202434] text-slate-900 dark:text-[#D4AF37] shadow-sm'
                          : 'text-slate-500 dark:text-[#A0A5B8]'
                      }`}
                    >
                      دخول
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('REGISTER');
                        clearAlerts();
                      }}
                      className={`py-2 rounded-lg cursor-pointer ${
                        authMode === 'REGISTER'
                          ? 'bg-white dark:bg-[#202434] text-slate-900 dark:text-[#D4AF37] shadow-sm'
                          : 'text-slate-500 dark:text-[#A0A5B8]'
                      }`}
                    >
                      حساب جديد
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('RESET');
                        clearAlerts();
                      }}
                      className={`py-2 rounded-lg cursor-pointer ${
                        authMode === 'RESET'
                          ? 'bg-white dark:bg-[#202434] text-slate-900 dark:text-[#D4AF37] shadow-sm'
                          : 'text-slate-500 dark:text-[#A0A5B8]'
                      }`}
                    >
                      استرجاع
                    </button>
                  </div>

                  {authMode === 'RESET' ? (
                    <div className="space-y-1.5">
                      <input
                        type="email"
                        dir="ltr"
                        required
                        value={resetTarget}
                        onChange={(e) => setResetTarget(e.target.value)}
                        placeholder="example@email.com"
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm focus:outline-none focus:border-[#D4AF37]"
                      />
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] leading-relaxed">
                        روابط استرجاع كلمة المرور تعمل فقط مع عناوين البريد الإلكتروني الحقيقية.
                      </p>
                    </div>
                  ) : (
                    <>
                      {authMode === 'REGISTER' && (
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="الاسم الكامل"
                          className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm focus:outline-none focus:border-[#D4AF37]"
                        />
                      )}
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+213 555 12 34 56"
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm focus:outline-none focus:border-[#D4AF37]"
                      />
                      <input
                        type="password"
                        dir="ltr"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="كلمة المرور (6 أحرف على الأقل)"
                        className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm focus:outline-none focus:border-[#D4AF37]"
                      />
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-[#202434] border border-white/10 text-white dark:text-[#D4AF37] text-sm font-bold cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>
                      {authMode === 'LOGIN'
                        ? 'تسجيل الدخول'
                        : authMode === 'REGISTER'
                          ? 'إنشاء الحساب'
                          : 'إرسال رابط الاسترجاع'}
                    </span>
                  </button>
                </form>
              )}

              {errorMsg && (
                <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-xs text-rose-600 dark:text-rose-300 leading-relaxed space-y-2.5">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                  {errorCode === 'auth/unauthorized-domain' && currentHost && (
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-black/5 dark:bg-black/25 px-2.5 py-2 border border-rose-500/20">
                      <code
                        dir="ltr"
                        className="text-[11px] font-mono break-all text-rose-700 dark:text-rose-200"
                      >
                        {currentHost}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyHost()}
                        className="shrink-0 inline-flex items-center gap-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        {copiedHost ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>نسخ النطاق</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )}
              {successMsg && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
                  {successMsg}
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                <span>دعم خاص بـ Super Admin عبر Google</span>
                <button
                  type="button"
                  onClick={onOpenDevTools}
                  className="inline-flex items-center gap-1 hover:text-[#D4AF37] cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>كود Flutter &amp; المحاكي</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
