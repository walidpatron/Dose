import { useState } from 'react';
import { Check, Globe, LogOut, Moon, Phone, Save, Sun, User } from 'lucide-react';
import { I18N } from '../../lib/i18n';
import { updateUserSettings } from '../../lib/doseService';
import type { AppLang, AppTheme, StoreDoc, UserProfile } from '../../types/dose';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface SettingsViewProps {
  profile: UserProfile;
  store?: StoreDoc | null;
  lang: AppLang;
  theme: AppTheme;
  onChangeLang: (lang: AppLang) => void;
  onChangeTheme: (theme: AppTheme) => void;
  onProfileUpdated: (next: Partial<UserProfile>) => void;
  onSignOut: () => void;
  onOpenDevTools?: () => void;
}

export function SettingsView({
  profile,
  store,
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onProfileUpdated,
  onSignOut,
  onOpenDevTools,
}: SettingsViewProps) {
  const t = I18N[lang];
  const [fullName, setFullName] = useState(profile.fullName);
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber ?? '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (fullName.trim().length < 2) {
      setErrorMsg('يرجى إدخال اسم لا يقل عن حرفين.');
      return;
    }
    setSaving(true);
    try {
      await updateUserSettings(profile.uid, {
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
      });
      onProfileUpdated({ fullName: fullName.trim(), phoneNumber: phoneNumber.trim() });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch {
      setErrorMsg('تعذّر حفظ التعديلات حالياً.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Account Summary */}
      <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {profile.photoUrl ? (
            <img
              src={profile.photoUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-[#D4AF37]/40"
            />
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center shrink-0">
              <User className="w-6 h-6" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-[#F8F9FA] truncate">
              {profile.fullName}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#A0A5B8] truncate" dir="ltr">
              {profile.email}
            </p>
            <p className="text-[11px] font-semibold text-[#D4AF37] mt-0.5">
              {profile.role === 'CUSTOMER' && t.customer}
              {profile.role === 'MERCHANT' && t.merchant}
              {profile.role === 'EMPLOYEE' && t.employee}
              {profile.role === 'SUPER_ADMIN' && t.superAdmin}
            </p>
          </div>
        </div>

        <PWAInstallButton compact label={t.installApp} />
      </div>

      {/* Language & Theme */}
      <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-5">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#F8F9FA]">
            <Globe className="w-4 h-4 text-[#D4AF37]" />
            <span>{t.language}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { code: 'ar', label: 'العربية' },
                { code: 'fr', label: 'Français' },
                { code: 'en', label: 'English' },
              ] as const
            ).map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => onChangeLang(item.code)}
                className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  lang === item.code
                    ? 'bg-[#D4AF37] text-[#12141D]'
                    : 'bg-slate-100 dark:bg-[#12141D] text-slate-700 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#F8F9FA]">
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 text-[#D4AF37]" />
            ) : (
              <Sun className="w-4 h-4 text-[#D4AF37]" />
            )}
            <span>{t.theme}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[#12141D] text-[#D4AF37] border border-[#D4AF37]'
                  : 'bg-slate-100 dark:bg-[#12141D] text-slate-700 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>{t.darkMode}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-slate-900 border-2 border-[#D4AF37]'
                  : 'bg-slate-100 dark:bg-[#12141D] text-slate-700 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>{t.lightMode}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Edit Personal Info */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4"
      >
        <h3 className="text-sm font-bold text-slate-900 dark:text-[#F8F9FA]">
          المعلومات الشخصية
        </h3>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
            الاسم الكامل
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={80}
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
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            maxLength={30}
            placeholder="+213 555 00 00 00"
            className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        {errorMsg && <p className="text-xs text-rose-500 font-semibold">{errorMsg}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold hover:bg-[#c5a02d] disabled:opacity-60 cursor-pointer"
        >
          {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          <span>{savedNotice ? 'تم الحفظ' : saving ? 'جاري الحفظ...' : t.save}</span>
        </button>
      </form>

      {/* Store Owner Contact Info (Read-only for Customers & Employees) */}
      {store && (
        <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#F8F9FA]">
            <Phone className="w-4 h-4 text-[#D4AF37]" />
            <span>معلومات التواصل — {store.name}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-[#A0A5B8]">
            <div>
              <span className="font-semibold text-slate-900 dark:text-[#F8F9FA]">صاحب المحل: </span>
              <span>{store.ownerName}</span>
            </div>
            {store.phone && (
              <div>
                <span className="font-semibold text-slate-900 dark:text-[#F8F9FA]">الهاتف: </span>
                <span dir="ltr">{store.phone}</span>
              </div>
            )}
            {store.whatsapp && (
              <div>
                <span className="font-semibold text-slate-900 dark:text-[#F8F9FA]">واتساب: </span>
                <span dir="ltr">{store.whatsapp}</span>
              </div>
            )}
            {store.workingHours && (
              <div>
                <span className="font-semibold text-slate-900 dark:text-[#F8F9FA]">أوقات العمل: </span>
                <span>{store.workingHours}</span>
              </div>
            )}
            {store.address && (
              <div className="sm:col-span-2">
                <span className="font-semibold text-slate-900 dark:text-[#F8F9FA]">العنوان: </span>
                <span>{store.address}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Optional developer tools link (hidden for Merchant accounts) */}
      {onOpenDevTools && profile.role !== 'MERCHANT' && (
        <button
          type="button"
          onClick={onOpenDevTools}
          className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#191C28] text-xs font-semibold text-slate-600 dark:text-[#A0A5B8] hover:border-[#D4AF37]/50 hover:text-[#D4AF37] transition-colors cursor-pointer"
        >
          استعراض كود Flutter وتحميل المشروع (.zip) / المحاكي التفاعلي
        </button>
      )}

      <button
        type="button"
        onClick={onSignOut}
        className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-sm font-bold hover:bg-rose-500/15 transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>{t.signOut}</span>
      </button>
    </div>
  );
}
