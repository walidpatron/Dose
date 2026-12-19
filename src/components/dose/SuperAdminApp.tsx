import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Store,
  Users,
  XCircle,
} from 'lucide-react';
import { I18N } from '../../lib/i18n';
import {
  adminDecideMerchantStore,
  adminSetUserStatus,
  getPlatformSettings,
  listAdminAuditLogs,
  listAllStoresAdmin,
  listAllUsersAdmin,
  savePlatformSettings,
} from '../../lib/doseService';
import type {
  AdminAuditLogDoc,
  AppLang,
  AppTheme,
  StoreDoc,
  UserProfile,
} from '../../types/dose';
import { SettingsView } from './SettingsView';

interface SuperAdminAppProps {
  profile: UserProfile;
  lang: AppLang;
  theme: AppTheme;
  onChangeLang: (lang: AppLang) => void;
  onChangeTheme: (theme: AppTheme) => void;
  onProfileUpdated: (next: Partial<UserProfile>) => void;
  onSignOut: () => void;
  onOpenDevTools: () => void;
}

type AdminTab = 'OVERVIEW' | 'STORES' | 'USERS' | 'LOGS' | 'SETTINGS';

export function SuperAdminApp({
  profile,
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onProfileUpdated,
  onSignOut,
  onOpenDevTools,
}: SuperAdminAppProps) {
  const t = I18N[lang];
  const [tab, setTab] = useState<AdminTab>('OVERVIEW');
  const [stores, setStores] = useState<StoreDoc[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<AdminAuditLogDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  // Platform settings state
  const [platformName, setPlatformName] = useState('DOSE');
  const [defaultTarget, setDefaultTarget] = useState(5);
  const [supportEmail, setSupportEmail] = useState('support@dose-parfum.dz');
  const [allowMerchantApps, setAllowMerchantApps] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sList, uList, lList, cfg] = await Promise.all([
        listAllStoresAdmin(),
        listAllUsersAdmin(),
        listAdminAuditLogs(),
        getPlatformSettings(),
      ]);
      setStores(sList);
      setUsers(uList);
      setLogs(lList);
      if (cfg) {
        setPlatformName(cfg.platformName);
        setDefaultTarget(cfg.defaultLoyaltyTarget);
        setSupportEmail(cfg.supportEmail ?? '');
        setAllowMerchantApps(cfg.allowNewMerchantApplications);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر تحميل بيانات الإدارة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleStoreDecision = async (
    store: StoreDoc,
    status: 'ACTIVE' | 'REJECTED' | 'SUSPENDED',
  ) => {
    const reason = reasonDrafts[store.storeId]?.trim() ?? '';
    if (status === 'REJECTED' && !reason) {
      setFeedback('يرجى كتابة سبب الرفض قبل تأكيد رفض المحل.');
      return;
    }
    try {
      await adminDecideMerchantStore({ admin: profile, store, status, reason });
      setFeedback(`تم تحديث حالة المحل "${store.name}" إلى ${status}.`);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر تنفيذ القرار.');
    }
  };

  const handleToggleUser = async (target: UserProfile) => {
    const next = target.accountStatus === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    try {
      await adminSetUserStatus({
        admin: profile,
        targetUser: target,
        status: next,
        reason: next === 'SUSPENDED' ? 'إيقاف من المشرف العام' : 'إعادة تفعيل من المشرف العام',
      });
      setFeedback(`تم تحديث حالة الحساب "${target.fullName}" إلى ${next}.`);
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر تحديث الحساب.');
    }
  };

  const handleSavePlatform = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await savePlatformSettings(profile, {
        platformName,
        defaultLoyaltyTarget: defaultTarget,
        supportEmail,
        allowNewMerchantApplications: allowMerchantApps,
      });
      setFeedback('تم حفظ إعدادات المنصة.');
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر حفظ الإعدادات.');
    }
  };

  const pendingStores = stores.filter((s) => s.status === 'PENDING_APPROVAL');
  const activeStores = stores.filter((s) => s.status === 'ACTIVE');
  const merchantsCount = users.filter((u) => u.role === 'MERCHANT').length;
  const customersCount = users.filter((u) => u.role === 'CUSTOMER').length;
  const employeesCount = users.filter((u) => u.role === 'EMPLOYEE').length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#12141D] text-slate-900 dark:text-[#F8F9FA] pb-24">
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#12141D]/90 backdrop-blur-md border-b border-slate-200 dark:border-white/10 pt-safe">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#D4AF37]" />
            <div>
              <p className="text-sm font-bold text-[#D4AF37]">DOSE · {t.superAdmin}</p>
              <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8]">{profile.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
          >
            تحديث
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-5">
        {feedback && (
          <div className="rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 p-3.5 text-xs font-bold text-slate-900 dark:text-[#F8F9FA]">
            {feedback}
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500">
            جاري تحميل لوحة المشرف العام...
          </div>
        ) : (
          <>
            {tab === 'OVERVIEW' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: 'إجمالي التجار', value: merchantsCount },
                    { label: 'بانتظار الموافقة', value: pendingStores.length, accent: true },
                    { label: 'متاجر مفعلة', value: activeStores.length },
                    { label: 'إجمالي المحلات', value: stores.length },
                    { label: 'الزبائن', value: customersCount },
                    { label: 'الموظفون', value: employeesCount },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 text-center"
                    >
                      <p
                        className={`text-2xl font-bold tabular-nums ${
                          kpi.accent ? 'text-amber-500' : 'text-[#D4AF37]'
                        }`}
                      >
                        {kpi.value}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] mt-1">
                        {kpi.label}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Pending Merchant Applications */}
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                  <h2 className="text-base font-bold">
                    طلبات انضمام التجار بانتظار الموافقة ({pendingStores.length})
                  </h2>
                  {pendingStores.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-[#A0A5B8] py-4 text-center">
                      لا توجد طلبات معلقة حالياً.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pendingStores.map((st) => (
                        <div
                          key={st.storeId}
                          className="rounded-2xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/10 p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold">{st.name}</p>
                              <p className="text-xs text-slate-500 dark:text-[#A0A5B8]">
                                {st.ownerName} · <span dir="ltr">{st.phone || st.email}</span>
                              </p>
                              {st.address && (
                                <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                                  {st.address}
                                </p>
                              )}
                            </div>
                            <span className="text-[11px] font-bold text-amber-500">
                              PENDING_APPROVAL
                            </span>
                          </div>
                          <input
                            type="text"
                            value={reasonDrafts[st.storeId] ?? ''}
                            onChange={(e) =>
                              setReasonDrafts((prev) => ({
                                ...prev,
                                [st.storeId]: e.target.value,
                              }))
                            }
                            placeholder="ملاحظة أو سبب الرفض (مطلوب عند الرفض)"
                            className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/15 px-3 text-xs focus:outline-none focus:border-[#D4AF37]"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => void handleStoreDecision(st, 'ACTIVE')}
                              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>موافقة وتفعيل</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleStoreDecision(st, 'REJECTED')}
                              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>رفض الطلب</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'STORES' && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold">جميع المحلات ({stores.length})</h2>
                {stores.map((st) => (
                  <div
                    key={st.storeId}
                    className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{st.name}</p>
                      <p className="text-xs text-slate-500 dark:text-[#A0A5B8]">
                        {st.ownerName} · كود: <span className="font-mono text-[#D4AF37]">{st.joinCode}</span> · عملاء: {st.totalCustomersCount} · مبيعات: {st.totalSalesCount}
                      </p>
                      <p className="text-[11px] font-bold mt-0.5 text-[#D4AF37]">{st.status}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {st.status !== 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => void handleStoreDecision(st, 'ACTIVE')}
                          className="min-h-[38px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          تفعيل
                        </button>
                      )}
                      {st.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() => void handleStoreDecision(st, 'SUSPENDED')}
                          className="min-h-[38px] px-3 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer"
                        >
                          إيقاف
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'USERS' && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold">إدارة المستخدمين ({users.length})</h2>
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
                  {users.map((u) => (
                    <div
                      key={u.uid}
                      className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm">{u.fullName}</p>
                        <p className="text-slate-500 dark:text-[#A0A5B8]" dir="ltr">
                          {u.email}
                        </p>
                        <p className="text-[#D4AF37] font-semibold mt-0.5">
                          {u.role} · {u.accountStatus}
                        </p>
                      </div>
                      {u.uid !== profile.uid && u.role !== 'SUPER_ADMIN' && (
                        <button
                          type="button"
                          onClick={() => void handleToggleUser(u)}
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer ${
                            u.accountStatus === 'SUSPENDED'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {u.accountStatus === 'SUSPENDED' ? 'إعادة تفعيل' : 'إيقاف الحساب'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'LOGS' && (
              <div className="space-y-3">
                <h2 className="text-lg font-bold">سجل العمليات الإدارية ({logs.length})</h2>
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
                  {logs.map((l) => (
                    <div key={l.logId} className="p-4 text-xs space-y-1">
                      <p className="font-bold text-[#D4AF37]">{l.action}</p>
                      <p className="text-slate-600 dark:text-[#A0A5B8]">
                        {l.actorEmail ?? l.actorUid} · الهدف: {l.targetType} ({l.targetId})
                      </p>
                      {l.reason && <p className="text-slate-500">السبب: {l.reason}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'SETTINGS' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleSavePlatform}
                  className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4"
                >
                  <h2 className="text-sm font-bold text-[#D4AF37]">إعدادات المنصة العامة</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={platformName}
                      onChange={(e) => setPlatformName(e.target.value)}
                      placeholder="اسم المنصة"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={defaultTarget}
                      onChange={(e) => setDefaultTarget(Number(e.target.value))}
                      placeholder="عدد مشتريات الولاء الافتراضي"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                  </div>
                  <input
                    type="email"
                    dir="ltr"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    placeholder="support@dose-parfum.dz"
                    className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                  />
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowMerchantApps}
                      onChange={(e) => setAllowMerchantApps(e.target.checked)}
                    />
                    <span>السماح بطلبات تسجيل تجار جدد</span>
                  </label>
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
                  >
                    حفظ إعدادات المنصة
                  </button>
                </form>

                <SettingsView
                  profile={profile}
                  lang={lang}
                  theme={theme}
                  onChangeLang={onChangeLang}
                  onChangeTheme={onChangeTheme}
                  onProfileUpdated={onProfileUpdated}
                  onSignOut={onSignOut}
                  onOpenDevTools={onOpenDevTools}
                />
              </div>
            )}
          </>
        )}
      </main>

      <nav
        aria-label="التنقل السفلي للمشرف العام"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#191C28]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/10 pb-safe"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 h-16">
          {(
            [
              { id: 'OVERVIEW', label: 'الطلبات', icon: LayoutDashboard },
              { id: 'STORES', label: 'المحلات', icon: Store },
              { id: 'USERS', label: 'المستخدمون', icon: Users },
              { id: 'LOGS', label: 'السجل', icon: ClipboardList },
              { id: 'SETTINGS', label: t.settings, icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer ${
                  active ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-[#A0A5B8]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
