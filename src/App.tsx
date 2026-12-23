import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth } from './lib/firebase';
import { LANG_DIR } from './lib/i18n';
import {
  acceptEmployeeInvite,
  createCustomerProfile,
  createOrEnsureSuperAdminProfile,
  findPendingInvitesByEmail,
  getUserProfile,
  isSuperAdminEmail,
  signOutAccount,
  updateUserSettings,
} from './lib/doseService';
import type { AppLang, AppTheme, UserProfile } from './types/dose';
import { OfflineIndicator } from './components/pwa/OfflineIndicator';
import { AuthScreen } from './components/dose/AuthScreen';
import { CustomerApp } from './components/dose/CustomerApp';
import { EmployeeApp } from './components/dose/EmployeeApp';
import { ErrorBoundary } from './components/dose/ErrorBoundary';
import { MerchantApp } from './components/dose/MerchantApp';
import { SuperAdminApp } from './components/dose/SuperAdminApp';

const DevToolsView = lazy(() =>
  import('./components/dose/DevToolsView').then((m) => ({ default: m.DevToolsView })),
);

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showDevTools, setShowDevTools] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const [lang, setLang] = useState<AppLang>(() => {
    const saved = localStorage.getItem('dose_lang');
    return saved === 'fr' || saved === 'en' ? saved : 'ar';
  });
  const [theme, setTheme] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('dose_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  // Sync HTML dir/lang and Tailwind v4 `.dark` class
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = LANG_DIR[lang];
    localStorage.setItem('dose_lang', lang);
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('dose_theme', theme);
  }, [theme]);

  const hydrateUserProfile = useCallback(
    async (user: FirebaseUser | null) => {
      if (!user) {
        setProfile(null);
        return;
      }

      // 1. Check verified bootstrap Super Admin email
      if (isSuperAdminEmail(user.email, user.emailVerified)) {
        const adminProfile = await createOrEnsureSuperAdminProfile(
          user.uid,
          user.displayName ?? 'Super Admin',
          user.email ?? '',
          user.photoURL ?? undefined,
          lang,
          theme,
        );
        setProfile(adminProfile);
        setLang(adminProfile.preferredLang);
        setTheme(adminProfile.preferredTheme);
        return;
      }

      // 2. Load existing profile
      let p = await getUserProfile(user.uid);

      // 3. Auto-check pending verified employee invites (works for both new and existing users)
      if (user.email && user.emailVerified && (!p || p.role === 'CUSTOMER')) {
        try {
          const pendingInvites = await findPendingInvitesByEmail(user.email);
          if (pendingInvites.length > 0) {
            if (!p) {
              p = await createCustomerProfile({
                uid: user.uid,
                fullName: pendingInvites[0].fullName || user.displayName || 'موظف DOSE',
                email: user.email,
                phoneNumber: pendingInvites[0].phoneNumber,
                photoUrl: user.photoURL ?? undefined,
                lang,
                theme,
              });
            }
            p = await acceptEmployeeInvite(p, pendingInvites[0]);
          }
        } catch {
          // Non-fatal: user remains in onboarding or customer role
        }
      }

      setProfile(p);
      if (p) {
        setLang(p.preferredLang);
        setTheme(p.preferredTheme);
      }
    },
    [lang, theme],
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      void hydrateUserProfile(user).finally(() => setAuthReady(true));
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChangeLang = (next: AppLang) => {
    setLang(next);
    if (profile) {
      setProfile((prev) => (prev ? { ...prev, preferredLang: next } : prev));
      void updateUserSettings(profile.uid, { preferredLang: next }).catch(() => undefined);
    }
  };

  const handleChangeTheme = (next: AppTheme) => {
    setTheme(next);
    if (profile) {
      setProfile((prev) => (prev ? { ...prev, preferredTheme: next } : prev));
      void updateUserSettings(profile.uid, { preferredTheme: next }).catch(() => undefined);
    }
  };

  const handleSignOut = () => {
    void signOutAccount().then(() => {
      setProfile(null);
      setFirebaseUser(null);
    });
  };

  const handleProfileUpdated = (next: Partial<UserProfile>) => {
    setProfile((prev) => (prev ? { ...prev, ...next } : prev));
  };

  if (showDevTools && profile?.role === 'SUPER_ADMIN') {
    return (
      <ErrorBoundary>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#12141D] text-[#D4AF37] flex items-center justify-center text-sm font-bold">
              جاري تحميل أدوات المطوّر...
            </div>
          }
        >
          <DevToolsView onBack={() => setShowDevTools(false)} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#12141D] text-[#F8F9FA] flex flex-col items-center justify-center gap-4">
        <img src="/pwa-192x192.png" alt="DOSE" className="w-16 h-16 rounded-2xl animate-pulse" />
        <p className="font-serif text-xl font-bold text-[#D4AF37]">DOSE</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      {mapsQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 w-full bg-amber-500 text-[#12141D] px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shadow-md"
        >
          <span>
            تم الوصول إلى حد الاستخدام المؤقت لمفتاح خريطة Google Maps التجريبي. يمكنك المتابعة بإدخال الإحداثيات يدوياً أو ربط مفتاح خاص بك.
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noreferrer"
              className="underline font-extrabold"
            >
              معرفة التفاصيل
            </a>
            <button
              type="button"
              onClick={() => setMapsQuotaExceeded(false)}
              className="px-2 py-0.5 rounded bg-[#12141D]/15 hover:bg-[#12141D]/25 cursor-pointer"
            >
              إخفاء
            </button>
          </div>
        </div>
      )}
      {!firebaseUser || !profile || profile.accountStatus !== 'ACTIVE' ? (
        <AuthScreen
          firebaseUser={firebaseUser}
          profile={profile}
          lang={lang}
          theme={theme}
          onChangeLang={handleChangeLang}
          onChangeTheme={handleChangeTheme}
          onAuthenticated={() => hydrateUserProfile(auth.currentUser)}
          onSignOut={handleSignOut}
        />
      ) : profile.role === 'SUPER_ADMIN' ? (
        <SuperAdminApp
          profile={profile}
          lang={lang}
          theme={theme}
          onChangeLang={handleChangeLang}
          onChangeTheme={handleChangeTheme}
          onProfileUpdated={handleProfileUpdated}
          onSignOut={handleSignOut}
          onOpenDevTools={() => setShowDevTools(true)}
        />
      ) : profile.role === 'MERCHANT' ? (
        <MerchantApp
          profile={profile}
          lang={lang}
          theme={theme}
          onChangeLang={handleChangeLang}
          onChangeTheme={handleChangeTheme}
          onProfileUpdated={handleProfileUpdated}
          onSignOut={handleSignOut}
        />
      ) : profile.role === 'EMPLOYEE' ? (
        <EmployeeApp
          profile={profile}
          lang={lang}
          theme={theme}
          onChangeLang={handleChangeLang}
          onChangeTheme={handleChangeTheme}
          onProfileUpdated={handleProfileUpdated}
          onSignOut={handleSignOut}
        />
      ) : (
        <CustomerApp
          profile={profile}
          lang={lang}
          theme={theme}
          onChangeLang={handleChangeLang}
          onChangeTheme={handleChangeTheme}
          onProfileUpdated={handleProfileUpdated}
          onSignOut={handleSignOut}
        />
      )}
      <OfflineIndicator />
    </ErrorBoundary>
  );
}
