import type { AppLang } from '../types/dose';

export const LANG_DIR: Record<AppLang, 'rtl' | 'ltr'> = {
  ar: 'rtl',
  fr: 'ltr',
  en: 'ltr',
};

export const I18N: Record<
  AppLang,
  {
    brandTag: string;
    signInGoogle: string;
    signOut: string;
    customer: string;
    merchant: string;
    employee: string;
    superAdmin: string;
    settings: string;
    language: string;
    theme: string;
    darkMode: string;
    lightMode: string;
    save: string;
    cancel: string;
    confirm: string;
    scanCard: string;
    loyaltyCard: string;
    rewards: string;
    history: string;
    offers: string;
    inventory: string;
    reports: string;
    customers: string;
    employees: string;
    storeInfo: string;
    dashboard: string;
    pendingTitle: string;
    pendingDesc: string;
    rejectedTitle: string;
    suspendedTitle: string;
    installApp: string;
  }
> = {
  ar: {
    brandTag: 'منصة تعبئة العطور والولاء 5+1',
    signInGoogle: 'المتابعة بحساب Google',
    signOut: 'تسجيل الخروج',
    customer: 'زبون',
    merchant: 'تاجر',
    employee: 'موظف',
    superAdmin: 'المشرف العام',
    settings: 'الإعدادات',
    language: 'اللغة',
    theme: 'المظهر',
    darkMode: 'داكن (أسود)',
    lightMode: 'فاتح (أبيض)',
    save: 'حفظ',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    scanCard: 'مسح بطاقة الزبون',
    loyaltyCard: 'بطاقة الولاء',
    rewards: 'المكافآت',
    history: 'السجل',
    offers: 'العروض',
    inventory: 'المخزون',
    reports: 'التقارير',
    customers: 'الزبائن',
    employees: 'الموظفون',
    storeInfo: 'بيانات المحل',
    dashboard: 'لوحة التحكم',
    pendingTitle: 'طلبك قيد المراجعة',
    pendingDesc: 'حساب التاجر ومحلك في انتظار موافقة المشرف العام. لا يمكنك الوصول إلى لوحة التحكم قبل التفعيل.',
    rejectedTitle: 'تم رفض طلب الانضمام',
    suspendedTitle: 'هذا الحساب موقوف مؤقتاً',
    installApp: 'تثبيت التطبيق',
  },
  fr: {
    brandTag: 'Plateforme Parfum & Fidélité 5+1',
    signInGoogle: 'Continuer avec Google',
    signOut: 'Déconnexion',
    customer: 'Client',
    merchant: 'Commerçant',
    employee: 'Employé',
    superAdmin: 'Super Admin',
    settings: 'Paramètres',
    language: 'Langue',
    theme: 'Apparence',
    darkMode: 'Sombre (Noir)',
    lightMode: 'Clair (Blanc)',
    save: 'Enregistrer',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    scanCard: 'Scanner la carte',
    loyaltyCard: 'Carte fidélité',
    rewards: 'Récompenses',
    history: 'Historique',
    offers: 'Offres',
    inventory: 'Stock',
    reports: 'Rapports',
    customers: 'Clients',
    employees: 'Employés',
    storeInfo: 'Boutique',
    dashboard: 'Tableau de bord',
    pendingTitle: 'Demande en attente',
    pendingDesc: 'Votre compte commerçant et votre boutique attendent la validation du Super Admin.',
    rejectedTitle: 'Demande refusée',
    suspendedTitle: 'Compte suspendu',
    installApp: "Installer l'app",
  },
  en: {
    brandTag: 'Perfume Refill & 5+1 Loyalty',
    signInGoogle: 'Continue with Google',
    signOut: 'Sign Out',
    customer: 'Customer',
    merchant: 'Merchant',
    employee: 'Employee',
    superAdmin: 'Super Admin',
    settings: 'Settings',
    language: 'Language',
    theme: 'Display Theme',
    darkMode: 'Dark (Black)',
    lightMode: 'Light (White)',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    scanCard: 'Scan Customer Card',
    loyaltyCard: 'Loyalty Card',
    rewards: 'Rewards',
    history: 'History',
    offers: 'Offers',
    inventory: 'Inventory',
    reports: 'Reports',
    customers: 'Customers',
    employees: 'Employees',
    storeInfo: 'Store Info',
    dashboard: 'Dashboard',
    pendingTitle: 'Pending Approval',
    pendingDesc: 'Your merchant account and store are awaiting Super Admin approval before dashboard access is enabled.',
    rejectedTitle: 'Application Rejected',
    suspendedTitle: 'Account Suspended',
    installApp: 'Install App',
  },
};
