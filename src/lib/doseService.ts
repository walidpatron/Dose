import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  buildInviteId,
  generateIdempotencyKey,
  generateShortCardId,
  generateStaticQrToken,
  generateStoreJoinCode,
  normalizePhoneEmail,
  sanitizeFirestoreId,
  sha256Hex,
} from './crypto';
import type {
  AdminAuditLogDoc,
  AppLang,
  AppTheme,
  BottleSizeDoc,
  CustomerCardDoc,
  CustomerDeviceDoc,
  EmployeeDoc,
  EmployeeInviteDoc,
  GeofenceEventDoc,
  GeofenceEventType,
  GeofenceRadiusM,
  GeofenceSettingsDoc,
  GeofenceStateDoc,
  LoyaltyTxDoc,
  NotificationAudience,
  NotificationDoc,
  OfferDoc,
  OfferOrderDoc,
  OfferOrderStatus,
  PlatformSettingsDoc,
  PrivateCardSecretDoc,
  ProductDoc,
  ProductPricingDoc,
  PurchaseLogDoc,
  QrTokenIndexDoc,
  StoreDoc,
  UserProfile,
  VerifiedQrPayload,
} from '../types/dose';

export const SUPER_ADMIN_EMAIL = 'walidpatron797@gmail.com';

export function isSuperAdminEmail(email?: string | null, verified?: boolean): boolean {
  return Boolean(
    verified && email && email.trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase(),
  );
}

// ---------------------------------------------------------------------------
// AUTH
// ---------------------------------------------------------------------------
export async function signInWithGooglePopup() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithPhoneAndPassword(phone: string, password: string) {
  const email = normalizePhoneEmail(phone);
  return signInWithEmailAndPassword(auth, email, password);
}

export async function registerWithPhoneAndPassword(
  fullName: string,
  phone: string,
  password: string,
) {
  const email = normalizePhoneEmail(phone);
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: fullName.trim() });
  return cred;
}

export async function sendAccountPasswordReset(emailOrPhone: string) {
  const target = emailOrPhone.includes('@')
    ? emailOrPhone.trim()
    : normalizePhoneEmail(emailOrPhone);
  return sendPasswordResetEmail(auth, target);
}

export async function signOutAccount() {
  return signOut(auth);
}

// ---------------------------------------------------------------------------
// USER PROFILES & ONBOARDING
// ---------------------------------------------------------------------------
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrEnsureSuperAdminProfile(
  uid: string,
  fullName: string,
  email: string,
  photoUrl?: string,
  lang: AppLang = 'ar',
  theme: AppTheme = 'dark',
): Promise<UserProfile> {
  const existing = await getUserProfile(uid);
  if (existing) return existing;
  const path = `users/${uid}`;
  const payload = {
    uid,
    fullName: fullName.trim().slice(0, 80) || 'Super Admin',
    email: email.trim().toLowerCase().slice(0, 120),
    ...(photoUrl ? { photoUrl: photoUrl.slice(0, 500) } : {}),
    role: 'SUPER_ADMIN' as const,
    accountStatus: 'ACTIVE' as const,
    preferredLang: lang,
    preferredTheme: theme,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid), payload);
    return (await getUserProfile(uid))!;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createCustomerProfile(params: {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  photoUrl?: string;
  lang?: AppLang;
  theme?: AppTheme;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  const payload = {
    uid: params.uid,
    fullName: params.fullName.trim().slice(0, 80),
    email: params.email.trim().toLowerCase().slice(0, 120),
    ...(params.phoneNumber?.trim() ? { phoneNumber: params.phoneNumber.trim().slice(0, 30) } : {}),
    ...(params.photoUrl?.trim() ? { photoUrl: params.photoUrl.trim().slice(0, 500) } : {}),
    role: 'CUSTOMER' as const,
    accountStatus: 'ACTIVE' as const,
    preferredLang: params.lang ?? 'ar',
    preferredTheme: params.theme ?? 'dark',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', params.uid), payload);
    return (await getUserProfile(params.uid))!;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Creates a MERCHANT profile strictly in PENDING_APPROVAL state alongside
 * an independent store space also strictly in PENDING_APPROVAL state.
 */
export async function submitMerchantApplication(params: {
  uid: string;
  ownerName: string;
  email: string;
  phoneNumber: string;
  storeName: string;
  address?: string;
  whatsapp?: string;
  workingHours?: string;
  photoUrl?: string;
  lang?: AppLang;
  theme?: AppTheme;
}): Promise<{ profile: UserProfile; store: StoreDoc }> {
  const storeId = sanitizeFirestoreId(`store_${params.uid.slice(0, 10)}_${Date.now()}`);
  const joinCode = generateStoreJoinCode();
  const batch = writeBatch(db);

  batch.set(doc(db, 'users', params.uid), {
    uid: params.uid,
    fullName: params.ownerName.trim().slice(0, 80),
    email: params.email.trim().toLowerCase().slice(0, 120),
    ...(params.phoneNumber.trim() ? { phoneNumber: params.phoneNumber.trim().slice(0, 30) } : {}),
    ...(params.photoUrl?.trim() ? { photoUrl: params.photoUrl.trim().slice(0, 500) } : {}),
    role: 'MERCHANT',
    accountStatus: 'PENDING_APPROVAL',
    storeId,
    preferredLang: params.lang ?? 'ar',
    preferredTheme: params.theme ?? 'dark',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'stores', storeId), {
    storeId,
    ownerUid: params.uid,
    name: params.storeName.trim().slice(0, 100),
    ownerName: params.ownerName.trim().slice(0, 80),
    ...(params.phoneNumber.trim() ? { phone: params.phoneNumber.trim().slice(0, 30) } : {}),
    ...(params.whatsapp?.trim() ? { whatsapp: params.whatsapp.trim().slice(0, 30) } : {}),
    email: params.email.trim().toLowerCase().slice(0, 120),
    ...(params.address?.trim() ? { address: params.address.trim().slice(0, 200) } : {}),
    ...(params.workingHours?.trim() ? { workingHours: params.workingHours.trim().slice(0, 100) } : {}),
    status: 'PENDING_APPROVAL',
    loyaltyRequiredPurchases: 5,
    loyaltyRewardTitle: 'قارورة عطر مجانية (متوسط آخر 5 مشتريات)',
    loyaltyTerms: 'اجمع 5 مشتريات مدفوعة مؤهلة للحصول على قارورة مجانية واحدة. الهدايا المجانية لا تُحتسب ضمن الدورة الجديدة.',
    joinCode,
    totalSalesCount: 0,
    totalCustomersCount: 0,
    totalLoyaltyOpsCount: 0,
    totalRewardsIssued: 0,
    totalRewardsRedeemed: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    const profile = (await getUserProfile(params.uid))!;
    const store = (await getStoreById(storeId))!;
    return { profile, store };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}`);
  }
}

export async function updateUserSettings(
  uid: string,
  updates: Partial<Pick<UserProfile, 'fullName' | 'phoneNumber' | 'preferredLang' | 'preferredTheme' | 'storeId'>>,
) {
  const path = `users/${uid}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.fullName !== undefined) clean.fullName = updates.fullName.trim().slice(0, 80);
  if (updates.phoneNumber !== undefined) clean.phoneNumber = updates.phoneNumber.trim().slice(0, 30);
  if (updates.preferredLang !== undefined) clean.preferredLang = updates.preferredLang;
  if (updates.preferredTheme !== undefined) clean.preferredTheme = updates.preferredTheme;
  if (updates.storeId !== undefined) clean.storeId = updates.storeId;
  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// EMPLOYEE INVITE CLAIMING
// ---------------------------------------------------------------------------
export async function findPendingInvitesByEmail(email: string): Promise<EmployeeInviteDoc[]> {
  const normalized = email.trim().toLowerCase();
  const path = 'employee_invites';
  try {
    const q = query(
      collection(db, path),
      where('email', '==', normalized),
      where('status', '==', 'PENDING'),
      limit(10),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as EmployeeInviteDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function acceptEmployeeInvite(
  userProfile: UserProfile,
  invite: EmployeeInviteDoc,
): Promise<UserProfile> {
  const inviteRef = doc(db, 'employee_invites', invite.inviteId);
  const employeeRef = doc(db, 'stores', invite.storeId, 'employees', userProfile.uid);
  const userRef = doc(db, 'users', userProfile.uid);

  const batch = writeBatch(db);
  batch.update(inviteRef, {
    status: 'ACCEPTED',
    updatedAt: serverTimestamp(),
  });
  batch.set(employeeRef, {
    employeeUid: userProfile.uid,
    storeId: invite.storeId,
    fullName: userProfile.fullName,
    email: userProfile.email.toLowerCase(),
    ...(userProfile.phoneNumber ? { phoneNumber: userProfile.phoneNumber } : {}),
    status: 'ACTIVE',
    canSell: invite.canSell,
    canRedeem: invite.canRedeem,
    canScanStock: invite.canScanStock,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(userRef, {
    role: 'EMPLOYEE',
    storeId: invite.storeId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return (await getUserProfile(userProfile.uid))!;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${invite.storeId}/employees/${userProfile.uid}`);
  }
}

// ---------------------------------------------------------------------------
// STORES & CUSTOMER DIGITAL CARDS (STATIC UNIQUE HASHED QR)
// ---------------------------------------------------------------------------
export async function getStoreById(storeId: string): Promise<StoreDoc | null> {
  const path = `stores/${storeId}`;
  try {
    const snap = await getDoc(doc(db, 'stores', storeId));
    return snap.exists() ? (snap.data() as StoreDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listActiveStores(): Promise<StoreDoc[]> {
  const path = 'stores';
  try {
    const q = query(collection(db, path), where('status', '==', 'ACTIVE'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StoreDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function findStoreByJoinCode(code: string): Promise<StoreDoc | null> {
  const normalized = code.trim().toUpperCase();
  const path = 'stores';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'ACTIVE'),
      where('joinCode', '==', normalized),
      limit(1),
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as StoreDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getCustomerCard(
  storeId: string,
  customerUid: string,
): Promise<CustomerCardDoc | null> {
  const path = `stores/${storeId}/customers/${customerUid}`;
  try {
    const snap = await getDoc(doc(db, 'stores', storeId, 'customers', customerUid));
    return snap.exists() ? (snap.data() as CustomerCardDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getPrivateCardSecret(
  customerUid: string,
  storeId: string,
): Promise<PrivateCardSecretDoc | null> {
  const path = `users/${customerUid}/private_cards/${storeId}`;
  try {
    const snap = await getDoc(doc(db, 'users', customerUid, 'private_cards', storeId));
    return snap.exists() ? (snap.data() as PrivateCardSecretDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Joins an ACTIVE store and atomically creates:
 * 1. Owner-only raw static random QR token (`users/{uid}/private_cards/{storeId}`)
 * 2. Hash lookup index (`qr_tokens/{sha256Hash}`) with ZERO PII
 * 3. Store-scoped loyalty card (`stores/{storeId}/customers/{uid}`)
 * 4. Increments store `totalCustomersCount`
 * 5. Links `user.storeId`
 */
export async function joinStoreAndCreateCard(
  profile: UserProfile,
  storeId: string,
): Promise<{ card: CustomerCardDoc; secret: PrivateCardSecretDoc }> {
  const existingCard = await getCustomerCard(storeId, profile.uid);
  const existingSecret = await getPrivateCardSecret(profile.uid, storeId);
  if (existingCard && existingSecret) {
    if (profile.storeId !== storeId) {
      await updateUserSettings(profile.uid, { storeId });
    }
    return { card: existingCard, secret: existingSecret };
  }

  const rawToken = generateStaticQrToken();
  const tokenHash = await sha256Hex(rawToken);
  const shortCardId = generateShortCardId();

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', profile.uid, 'private_cards', storeId), {
    storeId,
    customerUid: profile.uid,
    qrToken: rawToken,
    qrTokenHash: tokenHash,
    shortCardId,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'qr_tokens', tokenHash), {
    tokenHash,
    storeId,
    customerUid: profile.uid,
    shortCardId,
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'stores', storeId, 'customers', profile.uid), {
    customerUid: profile.uid,
    storeId,
    fullName: profile.fullName,
    ...(profile.photoUrl ? { photoUrl: profile.photoUrl } : {}),
    shortCardId,
    qrTokenHash: tokenHash,
    eligiblePurchases: 0,
    loyaltyBottleVolumesMl: [],
    rewardsAvailable: 0,
    rewardsRedeemedTotal: 0,
    lifetimePurchases: 0,
    status: 'ACTIVE',
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'stores', storeId), {
    totalCustomersCount: increment(1),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', profile.uid), {
    storeId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      card: (await getCustomerCard(storeId, profile.uid))!,
      secret: (await getPrivateCardSecret(profile.uid, storeId))!,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}/customers/${profile.uid}`);
  }
}

// ---------------------------------------------------------------------------
// QR VERIFICATION & ATOMIC 5+1 TRANSACTIONS (WITH IDEMPOTENCY KEYS)
// ---------------------------------------------------------------------------
export function calculateAverageBottleVolumeMl(
  volumes?: number[],
  fallback = 30,
): number {
  const valid = (volumes ?? []).filter((v) => Number.isFinite(v) && v > 0);
  if (valid.length === 0) return fallback;
  const avg = valid.reduce((sum, v) => sum + v, 0) / valid.length;
  return Math.max(5, Math.min(200, Math.round(avg)));
}

export async function verifyScannedQrToken(
  rawScannedValue: string,
  expectedStoreId: string,
): Promise<VerifiedQrPayload> {
  const cleaned = rawScannedValue.trim();
  if (!cleaned || cleaned.length < 16) {
    throw new Error('INVALID_QR_FORMAT');
  }

  const tokenHash = await sha256Hex(cleaned);
  let indexSnap;
  try {
    indexSnap = await getDoc(doc(db, 'qr_tokens', tokenHash));
  } catch {
    throw new Error('QR_NOT_FOUND_OR_DENIED');
  }
  if (!indexSnap.exists()) {
    throw new Error('QR_NOT_FOUND');
  }

  const indexData = indexSnap.data() as QrTokenIndexDoc;
  if (indexData.status !== 'ACTIVE') {
    throw new Error('QR_REVOKED');
  }
  if (indexData.storeId !== expectedStoreId) {
    throw new Error('WRONG_STORE');
  }

  const [store, card] = await Promise.all([
    getStoreById(expectedStoreId),
    getCustomerCard(expectedStoreId, indexData.customerUid),
  ]);
  if (!store || store.status !== 'ACTIVE') {
    throw new Error('STORE_INACTIVE');
  }
  if (!card || card.status !== 'ACTIVE') {
    throw new Error('CARD_SUSPENDED');
  }

  const averageVolumeMl = calculateAverageBottleVolumeMl(card.loyaltyBottleVolumesMl, 30);
  const remainingForReward = Math.max(0, store.loyaltyRequiredPurchases - card.eligiblePurchases);

  return {
    tokenHash,
    store,
    card,
    averageVolumeMl,
    remainingForReward,
  };
}

/**
 * Commits ONE eligible paid purchase using an Atomic Firestore Transaction + Idempotency Key.
 * Re-submitting with the same `idempotencyKey` is guaranteed to reject cleanly without double-counting.
 */
export async function commitLoyaltyPurchaseAtomic(params: {
  storeId: string;
  customerUid: string;
  staffProfile: UserProfile;
  idempotencyKey: string;
  productId?: string;
  productName?: string;
  volumeMl?: number;
  bottleSizeBarcode?: string;
  salePriceDzd?: number;
  concentrationPercent?: number;
}): Promise<{ tx: LoyaltyTxDoc; rewardUnlocked: boolean; deductedOilMl?: number }> {
  const txRef = doc(db, 'stores', params.storeId, 'transactions', params.idempotencyKey);
  const storeRef = doc(db, 'stores', params.storeId);
  const cardRef = doc(db, 'stores', params.storeId, 'customers', params.customerUid);
  let failedPath = `stores/${params.storeId}/transactions/${params.idempotencyKey}`;

  try {
    return await runTransaction(db, async (transaction) => {
      failedPath = `stores/${params.storeId}/transactions/${params.idempotencyKey}`;
      const existingTx = await transaction.get(txRef);
      if (existingTx.exists()) {
        throw new Error('DUPLICATE_TRANSACTION');
      }

      failedPath = `stores/${params.storeId}/customers/${params.customerUid}`;
      const [storeSnap, cardSnap] = await Promise.all([
        transaction.get(storeRef),
        transaction.get(cardRef),
      ]);
      if (!storeSnap.exists()) throw new Error('STORE_NOT_FOUND');
      if (!cardSnap.exists()) throw new Error('CARD_NOT_FOUND');

      const store = storeSnap.data() as StoreDoc;
      const card = cardSnap.data() as CustomerCardDoc;

      if (store.status !== 'ACTIVE') throw new Error('STORE_INACTIVE');
      if (card.status !== 'ACTIVE') throw new Error('CARD_SUSPENDED');

      // Calculate perfume oil deduction from bottle volume & concentration %
      const safeVol =
        params.volumeMl !== undefined
          ? Math.max(5, Math.min(200, Math.round(Number(params.volumeMl) || 30)))
          : undefined;
      const safeConcentration =
        params.concentrationPercent !== undefined && Number.isFinite(Number(params.concentrationPercent))
          ? Math.max(1, Math.min(100, Number(params.concentrationPercent)))
          : 100;
      const deductedOilMl =
        safeVol !== undefined
          ? Math.max(1, Math.min(safeVol, Math.round((safeVol * safeConcentration) / 100)))
          : undefined;
      const safeSalePrice =
        params.salePriceDzd !== undefined && Number.isFinite(Number(params.salePriceDzd))
          ? Math.max(0, Number(params.salePriceDzd))
          : undefined;

      if (params.productId && deductedOilMl !== undefined) {
        failedPath = `stores/${params.storeId}/products/${params.productId}`;
        const prodRef = doc(db, 'stores', params.storeId, 'products', params.productId);
        const prodSnap = await transaction.get(prodRef);
        if (!prodSnap.exists()) throw new Error('PRODUCT_NOT_FOUND');
        const prod = prodSnap.data() as ProductDoc;
        const currentStockMl = Math.max(0, Math.round(Number(prod.stockMl) || 0));
        if (currentStockMl < deductedOilMl) throw new Error('INSUFFICIENT_STOCK');
        const nextStockMl = currentStockMl - deductedOilMl;
        const alertThreshold = Math.max(0, Math.round(Number(prod.minStockAlertMl) || 0));
        transaction.update(prodRef, {
          stockMl: nextStockMl,
          updatedAt: serverTimestamp(),
        });
        if (nextStockMl <= alertThreshold) {
          const notifId = sanitizeFirestoreId(`ntf_ls_${Date.now()}_${prod.id.slice(-6)}`);
          const notifRef = doc(db, 'stores', params.storeId, 'notifications', notifId);
          failedPath = `stores/${params.storeId}/notifications/${notifId}`;
          transaction.set(notifRef, {
            id: notifId,
            storeId: params.storeId,
            audience: 'STAFF',
            type: 'LOW_STOCK',
            title: (nextStockMl === 0
              ? `نفاد المخزون: ${prod.name}`
              : `تنبيه نقص المخزون: ${prod.name}`
            ).slice(0, 120),
            body: (nextStockMl === 0
              ? `نفدت كمية "${prod.name}" بالكامل (0 ملل). يرجى إعادة التوريد.`
              : `المتبقي من "${prod.name}" هو ${nextStockMl} ملل (حد التنبيه: ${alertThreshold} ملل).`
            ).slice(0, 300),
            relatedId: prod.id,
            stockMl: nextStockMl,
            createdByUid: params.staffProfile.uid,
            createdAt: serverTimestamp(),
          });
        }
      }

      const target = Math.max(1, Math.round(Number(store.loyaltyRequiredPurchases) || 5));
      const eligibleBefore = Math.max(0, Math.round(Number(card.eligiblePurchases) || 0));
      const rewardsBefore = Math.max(0, Math.round(Number(card.rewardsAvailable) || 0));
      const lifetimeBefore = Math.max(0, Math.round(Number(card.lifetimePurchases) || 0));

      let eligibleAfter = eligibleBefore + 1;
      let rewardsAfter = rewardsBefore;
      let rewardUnlocked = false;
      const normalizedPrevVolumes = (card.loyaltyBottleVolumesMl ?? []).map((v) =>
        Math.max(5, Math.min(200, Math.round(Number(v) || 30))),
      );
      const nextVolumes = [...normalizedPrevVolumes, safeVol ?? 30].slice(-5);

      if (eligibleAfter >= target) {
        eligibleAfter = 0;
        rewardsAfter = rewardsBefore + 1;
        rewardUnlocked = true;
      }

      failedPath = `stores/${params.storeId}/customers/${params.customerUid}`;
      transaction.update(cardRef, {
        eligiblePurchases: eligibleAfter,
        loyaltyBottleVolumesMl: nextVolumes,
        rewardsAvailable: rewardsAfter,
        lifetimePurchases: lifetimeBefore + 1,
        updatedAt: serverTimestamp(),
      });

      failedPath = `stores/${params.storeId}`;
      transaction.update(storeRef, {
        totalSalesCount: Math.max(0, Math.round(Number(store.totalSalesCount) || 0)) + 1,
        totalLoyaltyOpsCount: Math.max(0, Math.round(Number(store.totalLoyaltyOpsCount) || 0)) + 1,
        totalRewardsIssued:
          Math.max(0, Math.round(Number(store.totalRewardsIssued) || 0)) + (rewardUnlocked ? 1 : 0),
        updatedAt: serverTimestamp(),
      });

      const txData = {
        txId: params.idempotencyKey,
        storeId: params.storeId,
        customerUid: params.customerUid,
        customerName: (card.fullName || 'زبون').trim().slice(0, 80),
        shortCardId: card.shortCardId.trim().slice(0, 16),
        staffUid: params.staffProfile.uid,
        staffName: (params.staffProfile.fullName || 'موظف').trim().slice(0, 80),
        staffRole:
          params.staffProfile.role === 'MERCHANT' || params.staffProfile.role === 'SUPER_ADMIN'
            ? params.staffProfile.role
            : ('EMPLOYEE' as const),
        type: 'PURCHASE' as const,
        ...(params.productId ? { productId: params.productId } : {}),
        ...(params.productName ? { productName: params.productName.trim().slice(0, 150) } : {}),
        ...(safeVol !== undefined ? { volumeMl: safeVol } : {}),
        ...(params.bottleSizeBarcode ? { bottleSizeBarcode: params.bottleSizeBarcode.trim().slice(0, 64) } : {}),
        ...(safeSalePrice !== undefined ? { salePriceDzd: safeSalePrice } : {}),
        ...(deductedOilMl !== undefined ? { concentrationPercent: safeConcentration, deductedOilMl } : {}),
        isFreeGift: false,
        eligibleBefore,
        eligibleAfter,
        rewardsBefore,
        rewardsAfter,
        createdAt: serverTimestamp(),
      };
      failedPath = `stores/${params.storeId}/transactions/${params.idempotencyKey}`;
      transaction.set(txRef, txData);

      return { tx: txData as unknown as LoyaltyTxDoc, rewardUnlocked, deductedOilMl };
    });
  } catch (error) {
    if (error instanceof Error && ['DUPLICATE_TRANSACTION', 'INSUFFICIENT_STOCK', 'STORE_INACTIVE', 'CARD_SUSPENDED', 'PRODUCT_NOT_FOUND'].includes(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, failedPath);
  }
}

/**
 * Redeems ONE earned free reward atomically with Idempotency Key.
 * Free gifts NEVER increment eligiblePurchases.
 */
export async function commitRewardRedemptionAtomic(params: {
  storeId: string;
  customerUid: string;
  staffProfile: UserProfile;
  idempotencyKey: string;
  volumeMl?: number;
}): Promise<LoyaltyTxDoc> {
  const txRef = doc(db, 'stores', params.storeId, 'transactions', params.idempotencyKey);
  const storeRef = doc(db, 'stores', params.storeId);
  const cardRef = doc(db, 'stores', params.storeId, 'customers', params.customerUid);

  try {
    return await runTransaction(db, async (transaction) => {
      const existingTx = await transaction.get(txRef);
      if (existingTx.exists()) throw new Error('DUPLICATE_TRANSACTION');

      const [storeSnap, cardSnap] = await Promise.all([
        transaction.get(storeRef),
        transaction.get(cardRef),
      ]);
      if (!storeSnap.exists() || !cardSnap.exists()) throw new Error('NOT_FOUND');

      const store = storeSnap.data() as StoreDoc;
      const card = cardSnap.data() as CustomerCardDoc;

      if (store.status !== 'ACTIVE') throw new Error('STORE_INACTIVE');
      if (card.status !== 'ACTIVE') throw new Error('CARD_SUSPENDED');
      if (card.rewardsAvailable < 1) throw new Error('NO_REWARD_AVAILABLE');

      const eligibleBefore = Math.max(0, Math.round(Number(card.eligiblePurchases) || 0));
      const rewardsBefore = Math.max(0, Math.round(Number(card.rewardsAvailable) || 0));
      const rewardsRedeemedBefore = Math.max(0, Math.round(Number(card.rewardsRedeemedTotal) || 0));
      const rewardsAfter = rewardsBefore - 1;

      transaction.update(cardRef, {
        rewardsAvailable: rewardsAfter,
        rewardsRedeemedTotal: rewardsRedeemedBefore + 1,
        loyaltyBottleVolumesMl: [],
        updatedAt: serverTimestamp(),
      });

      transaction.update(storeRef, {
        totalLoyaltyOpsCount: Math.max(0, Math.round(Number(store.totalLoyaltyOpsCount) || 0)) + 1,
        totalRewardsRedeemed: Math.max(0, Math.round(Number(store.totalRewardsRedeemed) || 0)) + 1,
        updatedAt: serverTimestamp(),
      });

      const safeVol =
        params.volumeMl !== undefined
          ? Math.max(5, Math.min(200, Math.round(Number(params.volumeMl) || 30)))
          : undefined;

      const txData = {
        txId: params.idempotencyKey,
        storeId: params.storeId,
        customerUid: params.customerUid,
        customerName: (card.fullName || 'زبون').trim().slice(0, 80),
        shortCardId: card.shortCardId.trim().slice(0, 16),
        staffUid: params.staffProfile.uid,
        staffName: (params.staffProfile.fullName || 'موظف').trim().slice(0, 80),
        staffRole:
          params.staffProfile.role === 'MERCHANT' || params.staffProfile.role === 'SUPER_ADMIN'
            ? params.staffProfile.role
            : ('EMPLOYEE' as const),
        type: 'REWARD_REDEEM' as const,
        productName: store.loyaltyRewardTitle.trim().slice(0, 150),
        ...(safeVol !== undefined ? { volumeMl: safeVol } : {}),
        isFreeGift: true,
        eligibleBefore,
        eligibleAfter: eligibleBefore, // Free gift never counts as eligible purchase
        rewardsBefore,
        rewardsAfter,
        createdAt: serverTimestamp(),
      };
      transaction.set(txRef, txData);
      return txData as unknown as LoyaltyTxDoc;
    });
  } catch (error) {
    if (error instanceof Error && ['DUPLICATE_TRANSACTION', 'NO_REWARD_AVAILABLE', 'STORE_INACTIVE', 'CARD_SUSPENDED'].includes(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `stores/${params.storeId}/transactions/${params.idempotencyKey}`);
  }
}

export async function reverseTransactionAtomic(params: {
  storeId: string;
  originalTx: LoyaltyTxDoc;
  actorProfile: UserProfile;
  reason: string;
}): Promise<void> {
  const reversalKey = generateIdempotencyKey('rev');
  const revRef = doc(db, 'stores', params.storeId, 'transactions', reversalKey);
  const cardRef = doc(db, 'stores', params.storeId, 'customers', params.originalTx.customerUid);

  try {
    await runTransaction(db, async (transaction) => {
      const cardSnap = await transaction.get(cardRef);
      if (!cardSnap.exists()) throw new Error('CARD_NOT_FOUND');
      const card = cardSnap.data() as CustomerCardDoc;

      const eligibleBefore = card.eligiblePurchases;
      const rewardsBefore = card.rewardsAvailable;
      let eligibleAfter = eligibleBefore;
      let rewardsAfter = rewardsBefore;

      if (params.originalTx.type === 'PURCHASE') {
        if (eligibleBefore > 0) {
          eligibleAfter = eligibleBefore - 1;
        } else if (rewardsBefore > 0 && params.originalTx.rewardsAfter > params.originalTx.rewardsBefore) {
          rewardsAfter = rewardsBefore - 1;
          eligibleAfter = params.originalTx.eligibleBefore;
        }
      } else if (params.originalTx.type === 'REWARD_REDEEM') {
        rewardsAfter = rewardsBefore + 1;
      }

      transaction.update(cardRef, {
        eligiblePurchases: eligibleAfter,
        rewardsAvailable: rewardsAfter,
        updatedAt: serverTimestamp(),
      });

      transaction.set(revRef, {
        txId: reversalKey,
        storeId: params.storeId,
        customerUid: params.originalTx.customerUid,
        customerName: card.fullName,
        shortCardId: card.shortCardId,
        staffUid: params.actorProfile.uid,
        staffName: params.actorProfile.fullName,
        staffRole:
          params.actorProfile.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'MERCHANT',
        type: 'REVERSAL',
        isFreeGift: false,
        eligibleBefore,
        eligibleAfter,
        rewardsBefore,
        rewardsAfter,
        reversedTxId: params.originalTx.txId,
        reversalReason: params.reason.trim().slice(0, 300) || 'تصحيح إداري',
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${params.storeId}/transactions/${reversalKey}`);
  }
}

// ---------------------------------------------------------------------------
// LISTING & QUERIES (BOUNDED WITH LIMIT)
// ---------------------------------------------------------------------------
export async function listStoreCustomers(storeId: string): Promise<CustomerCardDoc[]> {
  const path = `stores/${storeId}/customers`;
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100)));
    return snap.docs.map((d) => d.data() as CustomerCardDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStoreEmployees(storeId: string): Promise<EmployeeDoc[]> {
  const path = `stores/${storeId}/employees`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => d.data() as EmployeeDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStoreInvites(storeId: string): Promise<EmployeeInviteDoc[]> {
  const path = 'employee_invites';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('storeId', '==', storeId), limit(50)),
    );
    return snap.docs.map((d) => d.data() as EmployeeInviteDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStoreProducts(storeId: string): Promise<ProductDoc[]> {
  const path = `stores/${storeId}/products`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as ProductDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStoreProductPricing(storeId: string): Promise<ProductPricingDoc[]> {
  const path = `stores/${storeId}/product_pricing`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as ProductPricingDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStoreBottleSizes(storeId: string): Promise<BottleSizeDoc[]> {
  const path = `stores/${storeId}/bottle_sizes`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs
      .map((d) => d.data() as BottleSizeDoc)
      .sort((a, b) => a.volumeMl - b.volumeMl);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStoreOffers(storeId: string, onlyActive = false): Promise<OfferDoc[]> {
  const path = `stores/${storeId}/offers`;
  try {
    const q = onlyActive
      ? query(collection(db, path), where('isActive', '==', true), limit(50))
      : query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OfferDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStoreTransactions(
  storeId: string,
  filter?: { customerUid?: string; staffUid?: string },
): Promise<LoyaltyTxDoc[]> {
  const path = `stores/${storeId}/transactions`;
  try {
    const constraints = [];
    if (filter?.customerUid) constraints.push(where('customerUid', '==', filter.customerUid));
    if (filter?.staffUid) constraints.push(where('staffUid', '==', filter.staffUid));
    constraints.push(limit(100));
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return snap.docs
      .map((d) => d.data() as LoyaltyTxDoc)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listStorePurchases(storeId: string): Promise<PurchaseLogDoc[]> {
  const path = `stores/${storeId}/purchases`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs
      .map((d) => d.data() as PurchaseLogDoc)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// MERCHANT MANAGEMENT ACTIONS
// ---------------------------------------------------------------------------
export async function updateStoreDetails(
  storeId: string,
  updates: Partial<
    Pick<
      StoreDoc,
      | 'name'
      | 'ownerName'
      | 'logoUrl'
      | 'phone'
      | 'whatsapp'
      | 'email'
      | 'address'
      | 'workingHours'
      | 'loyaltyRequiredPurchases'
      | 'loyaltyRewardTitle'
      | 'loyaltyTerms'
    >
  >,
) {
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  Object.entries(updates).forEach(([k, v]) => {
    if (v !== undefined) clean[k] = typeof v === 'string' ? v.trim() : v;
  });
  try {
    await updateDoc(doc(db, 'stores', storeId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}`);
  }
}

export async function createEmployeeInvite(params: {
  store: StoreDoc;
  merchantUid: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  canSell: boolean;
  canRedeem: boolean;
  canScanStock: boolean;
}): Promise<EmployeeInviteDoc> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const inviteId = buildInviteId(params.store.storeId, normalizedEmail);
  const data = {
    inviteId,
    storeId: params.store.storeId,
    storeName: params.store.name,
    email: normalizedEmail,
    fullName: params.fullName.trim().slice(0, 80),
    ...(params.phoneNumber?.trim() ? { phoneNumber: params.phoneNumber.trim().slice(0, 30) } : {}),
    canSell: params.canSell,
    canRedeem: params.canRedeem,
    canScanStock: params.canScanStock,
    status: 'PENDING' as const,
    createdByUid: params.merchantUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'employee_invites', inviteId), data);
    return data as unknown as EmployeeInviteDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `employee_invites/${inviteId}`);
  }
}

export async function revokeEmployeeInvite(inviteId: string) {
  try {
    await updateDoc(doc(db, 'employee_invites', inviteId), {
      status: 'REVOKED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `employee_invites/${inviteId}`);
  }
}

export async function updateEmployeeRecord(
  storeId: string,
  employeeUid: string,
  updates: Partial<Pick<EmployeeDoc, 'status' | 'canSell' | 'canRedeem' | 'canScanStock'>>,
) {
  try {
    await updateDoc(doc(db, 'stores', storeId, 'employees', employeeUid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}/employees/${employeeUid}`);
  }
}

export async function updateCustomerCardStatus(
  storeId: string,
  customerUid: string,
  status: 'ACTIVE' | 'SUSPENDED',
) {
  try {
    await updateDoc(doc(db, 'stores', storeId, 'customers', customerUid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}/customers/${customerUid}`);
  }
}

export async function createProductWithPricing(params: {
  storeId: string;
  name: string;
  scentNotes: string;
  barcode: string;
  stockMl: number;
  minStockAlertMl: number;
  costPricePerMlDzd: number;
  sellingPricePerMlDzd: number;
  supplierName?: string;
  imageUrl?: string;
}) {
  const productId = sanitizeFirestoreId(`prod_${Date.now()}`);
  const stockMl = Math.max(0, Math.floor(params.stockMl));
  const batch = writeBatch(db);

  batch.set(doc(db, 'stores', params.storeId, 'products', productId), {
    id: productId,
    storeId: params.storeId,
    name: params.name.trim().slice(0, 120),
    scentNotes: params.scentNotes.trim().slice(0, 200),
    barcode: params.barcode.trim().slice(0, 64),
    stockMl,
    minStockAlertMl: Math.max(0, Math.floor(params.minStockAlertMl)),
    ...(params.imageUrl?.trim() ? { imageUrl: params.imageUrl.trim().slice(0, 500) } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'stores', params.storeId, 'product_pricing', productId), {
    productId,
    storeId: params.storeId,
    costPricePerMlDzd: Math.max(0, Number(params.costPricePerMlDzd)),
    sellingPricePerMlDzd: Math.max(0, Number(params.sellingPricePerMlDzd)),
    updatedAt: serverTimestamp(),
  });

  if (stockMl > 0) {
    const purchaseId = sanitizeFirestoreId(`pur_${Date.now()}`);
    batch.set(doc(db, 'stores', params.storeId, 'purchases', purchaseId), {
      id: purchaseId,
      storeId: params.storeId,
      productId,
      productName: params.name.trim().slice(0, 150),
      volumeMl: stockMl,
      costPerMlDzd: Math.max(0, Number(params.costPricePerMlDzd)),
      totalCostDzd: Math.max(0, stockMl * Number(params.costPricePerMlDzd)),
      supplierName: (params.supplierName?.trim() || 'توريد جديد').slice(0, 120),
      createdAt: serverTimestamp(),
    });
  }

  const alertMl = Math.max(0, Math.floor(params.minStockAlertMl));
  if (stockMl <= alertMl && auth.currentUser?.uid) {
    const notifId = sanitizeFirestoreId(`ntf_ls_${Date.now()}_${productId.slice(-6)}`);
    batch.set(doc(db, 'stores', params.storeId, 'notifications', notifId), {
      id: notifId,
      storeId: params.storeId,
      audience: 'STAFF',
      type: 'LOW_STOCK',
      title: (stockMl === 0
        ? `نفاد المخزون: ${params.name.trim()}`
        : `تنبيه نقص المخزون: ${params.name.trim()}`
      ).slice(0, 120),
      body: `المتبقي من "${params.name.trim()}" هو ${stockMl} ملل (حد التنبيه: ${alertMl} ملل).`.slice(0, 300),
      relatedId: productId,
      stockMl,
      createdByUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${params.storeId}/products/${productId}`);
  }
}

export async function updateProductStockAndLogRestock(params: {
  storeId: string;
  product: ProductDoc;
  newStockMl: number;
  costPricePerMlDzd: number;
  supplierName?: string;
}) {
  const safeMl = Math.max(0, Math.floor(params.newStockMl));
  const batch = writeBatch(db);
  batch.update(doc(db, 'stores', params.storeId, 'products', params.product.id), {
    stockMl: safeMl,
    updatedAt: serverTimestamp(),
  });
  if (safeMl > params.product.stockMl) {
    const delta = safeMl - params.product.stockMl;
    const purchaseId = sanitizeFirestoreId(`pur_${Date.now()}`);
    batch.set(doc(db, 'stores', params.storeId, 'purchases', purchaseId), {
      id: purchaseId,
      storeId: params.storeId,
      productId: params.product.id,
      productName: params.product.name.slice(0, 150),
      volumeMl: delta,
      costPerMlDzd: Math.max(0, params.costPricePerMlDzd),
      totalCostDzd: Math.max(0, delta * params.costPricePerMlDzd),
      supplierName: (params.supplierName?.trim() || 'تعزيز المخزون').slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } else if (
    safeMl < params.product.stockMl &&
    safeMl <= Math.max(0, Math.floor(params.product.minStockAlertMl)) &&
    auth.currentUser?.uid
  ) {
    const alertMl = Math.max(0, Math.floor(params.product.minStockAlertMl));
    const notifId = sanitizeFirestoreId(`ntf_ls_${Date.now()}_${params.product.id.slice(-6)}`);
    batch.set(doc(db, 'stores', params.storeId, 'notifications', notifId), {
      id: notifId,
      storeId: params.storeId,
      audience: 'STAFF',
      type: 'LOW_STOCK',
      title: (safeMl === 0
        ? `نفاد المخزون: ${params.product.name}`
        : `تنبيه نقص المخزون: ${params.product.name}`
      ).slice(0, 120),
      body: (safeMl === 0
        ? `نفدت كمية "${params.product.name}" بالكامل (0 ملل). يرجى إعادة التوريد.`
        : `المتبقي من "${params.product.name}" هو ${safeMl} ملل (حد التنبيه: ${alertMl} ملل).`
      ).slice(0, 300),
      relatedId: params.product.id,
      stockMl: safeMl,
      createdByUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${params.storeId}/products/${params.product.id}`);
  }
}

export async function deleteProductWithPricing(storeId: string, productId: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'stores', storeId, 'products', productId));
  batch.delete(doc(db, 'stores', storeId, 'product_pricing', productId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${storeId}/products/${productId}`);
  }
}

export async function addStoreBottleSize(
  storeId: string,
  size: {
    volumeMl: number;
    labelAr: string;
    barcode: string;
    sellingPriceDzd?: number;
    concentrationPercent?: number;
  },
) {
  const id = sanitizeFirestoreId(`sz_${Math.round(size.volumeMl)}_${Date.now()}`);
  const safePrice =
    size.sellingPriceDzd !== undefined && !Number.isNaN(size.sellingPriceDzd)
      ? Math.max(0, Number(size.sellingPriceDzd))
      : undefined;
  const safeConc =
    size.concentrationPercent !== undefined && !Number.isNaN(size.concentrationPercent)
      ? Math.max(1, Math.min(100, Number(size.concentrationPercent)))
      : 100;
  try {
    await setDoc(doc(db, 'stores', storeId, 'bottle_sizes', id), {
      id,
      storeId,
      volumeMl: Math.max(5, Math.min(200, Math.round(size.volumeMl))),
      labelAr: size.labelAr.trim().slice(0, 80),
      barcode: size.barcode.trim().slice(0, 64),
      ...(safePrice !== undefined ? { sellingPriceDzd: safePrice } : {}),
      concentrationPercent: safeConc,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${storeId}/bottle_sizes/${id}`);
  }
}

export async function updateStoreBottleSize(
  storeId: string,
  size: BottleSizeDoc,
  updates: { sellingPriceDzd?: number; concentrationPercent?: number },
) {
  const safePrice =
    updates.sellingPriceDzd !== undefined && !Number.isNaN(updates.sellingPriceDzd)
      ? Math.max(0, Number(updates.sellingPriceDzd))
      : size.sellingPriceDzd;
  const safeConc =
    updates.concentrationPercent !== undefined && !Number.isNaN(updates.concentrationPercent)
      ? Math.max(1, Math.min(100, Number(updates.concentrationPercent)))
      : size.concentrationPercent ?? 100;
  try {
    await setDoc(doc(db, 'stores', storeId, 'bottle_sizes', size.id), {
      id: size.id,
      storeId,
      volumeMl: size.volumeMl,
      labelAr: size.labelAr,
      barcode: size.barcode,
      ...(safePrice !== undefined ? { sellingPriceDzd: safePrice } : {}),
      concentrationPercent: safeConc,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}/bottle_sizes/${size.id}`);
  }
}

export async function deleteStoreBottleSize(storeId: string, sizeId: string) {
  try {
    await deleteDoc(doc(db, 'stores', storeId, 'bottle_sizes', sizeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${storeId}/bottle_sizes/${sizeId}`);
  }
}

export async function seedDefaultBottleSizes(storeId: string) {
  const defaults = [
    { ml: 5, price: 300, conc: 35 },
    { ml: 10, price: 500, conc: 35 },
    { ml: 15, price: 700, conc: 30 },
    { ml: 20, price: 900, conc: 30 },
    { ml: 30, price: 1200, conc: 30 },
    { ml: 50, price: 1800, conc: 30 },
    { ml: 100, price: 3200, conc: 25 },
    { ml: 150, price: 4500, conc: 25 },
    { ml: 200, price: 5800, conc: 25 },
  ];
  const batch = writeBatch(db);
  for (const item of defaults) {
    const id = `sz_${item.ml}`;
    batch.set(doc(db, 'stores', storeId, 'bottle_sizes', id), {
      id,
      storeId,
      volumeMl: item.ml,
      labelAr: `قارورة ${item.ml} ملل`,
      barcode: `SZ-${String(item.ml).padStart(3, '0')}ML`,
      sellingPriceDzd: item.price,
      concentrationPercent: item.conc,
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}/bottle_sizes`);
  }
}

export async function createStoreOffer(params: {
  storeId: string;
  title: string;
  description: string;
  scentNotes?: string;
  priceDzd: number;
  imageUrl?: string;
}) {
  const id = sanitizeFirestoreId(`offer_${Date.now()}`);
  const trimmedImage = params.imageUrl?.trim();
  if (trimmedImage && trimmedImage.length > 250000) {
    throw new Error('حجم الصورة كبير جداً. يرجى اختيار صورة أصغر.');
  }
  const cleanTitle = params.title.trim().slice(0, 120);
  const cleanDesc = params.description.trim().slice(0, 400);
  const cleanNotes = params.scentNotes?.trim().slice(0, 200);
  const cleanPrice = Math.max(0, Number(params.priceDzd));

  const batch = writeBatch(db);
  batch.set(doc(db, 'stores', params.storeId, 'offers', id), {
    id,
    storeId: params.storeId,
    title: cleanTitle,
    description: cleanDesc,
    ...(cleanNotes ? { scentNotes: cleanNotes } : {}),
    priceDzd: cleanPrice,
    ...(trimmedImage ? { imageUrl: trimmedImage } : {}),
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (auth.currentUser?.uid) {
    const notifId = sanitizeFirestoreId(`ntf_of_${Date.now()}`);
    const bodyDetail = cleanNotes || cleanDesc || 'تصفّح العرض الجديد الآن داخل التطبيق.';
    batch.set(doc(db, 'stores', params.storeId, 'notifications', notifId), {
      id: notifId,
      storeId: params.storeId,
      audience: 'CUSTOMER',
      type: 'NEW_OFFER',
      title: `عرض جديد: ${cleanTitle}`.slice(0, 120),
      body: `${cleanPrice.toLocaleString('en-US')} د.ج — ${bodyDetail}`.slice(0, 300),
      relatedId: id,
      createdByUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${params.storeId}/offers/${id}`);
  }
}

export function subscribeStoreNotifications(
  storeId: string,
  audience: NotificationAudience,
  onUpdate: (items: NotificationDoc[]) => void,
): () => void {
  const q = query(
    collection(db, 'stores', storeId, 'notifications'),
    where('audience', '==', audience),
    limit(30),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as NotificationDoc)
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onUpdate(items);
    },
    () => {
      // Non-fatal: ignore transient permission/offline listener errors
    },
  );
}

export async function toggleStoreOffer(storeId: string, offerId: string, isActive: boolean) {
  try {
    await updateDoc(doc(db, 'stores', storeId, 'offers', offerId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}/offers/${offerId}`);
  }
}

export async function deleteStoreOffer(storeId: string, offerId: string) {
  try {
    await deleteDoc(doc(db, 'stores', storeId, 'offers', offerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${storeId}/offers/${offerId}`);
  }
}

// ---------------------------------------------------------------------------
// SUPER ADMIN OPERATIONS
// ---------------------------------------------------------------------------
export async function listAllStoresAdmin(): Promise<StoreDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'stores'), limit(200)));
    return snap.docs
      .map((d) => d.data() as StoreDoc)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'stores');
  }
}

export async function listAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(200)));
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function listAdminAuditLogs(): Promise<AdminAuditLogDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admin_audit_logs'), limit(100)));
    return snap.docs
      .map((d) => d.data() as AdminAuditLogDoc)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_audit_logs');
  }
}

export async function adminDecideMerchantStore(params: {
  admin: UserProfile;
  store: StoreDoc;
  status: 'ACTIVE' | 'REJECTED' | 'SUSPENDED';
  reason?: string;
}) {
  const logId = generateIdempotencyKey('log');
  const batch = writeBatch(db);
  batch.update(doc(db, 'stores', params.store.storeId), {
    status: params.status,
    ...(params.reason !== undefined ? { rejectionReason: params.reason.trim().slice(0, 300) } : {}),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', params.store.ownerUid), {
    accountStatus: params.status,
    ...(params.reason !== undefined ? { rejectionReason: params.reason.trim().slice(0, 300) } : {}),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'admin_audit_logs', logId), {
    logId,
    actorUid: params.admin.uid,
    actorEmail: params.admin.email,
    action: `STORE_${params.status}`,
    targetType: 'STORE',
    targetId: params.store.storeId,
    ...(params.reason?.trim() ? { reason: params.reason.trim().slice(0, 400) } : {}),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${params.store.storeId}`);
  }
}

export async function adminSetUserStatus(params: {
  admin: UserProfile;
  targetUser: UserProfile;
  status: 'ACTIVE' | 'SUSPENDED';
  reason?: string;
}) {
  const logId = generateIdempotencyKey('log');
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', params.targetUser.uid), {
    accountStatus: params.status,
    ...(params.reason !== undefined ? { rejectionReason: params.reason.trim().slice(0, 300) } : {}),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'admin_audit_logs', logId), {
    logId,
    actorUid: params.admin.uid,
    actorEmail: params.admin.email,
    action: `USER_${params.status}`,
    targetType: 'USER',
    targetId: params.targetUser.uid,
    ...(params.reason?.trim() ? { reason: params.reason.trim().slice(0, 400) } : {}),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.targetUser.uid}`);
  }
}

export async function getPlatformSettings(): Promise<PlatformSettingsDoc | null> {
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'config'));
    return snap.exists() ? (snap.data() as PlatformSettingsDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'platform_settings/config');
  }
}

export async function savePlatformSettings(
  admin: UserProfile,
  settings: Omit<PlatformSettingsDoc, 'updatedAt'>,
) {
  const logId = generateIdempotencyKey('log');
  const batch = writeBatch(db);
  batch.set(doc(db, 'platform_settings', 'config'), {
    platformName: settings.platformName.trim().slice(0, 80),
    defaultLoyaltyTarget: Math.max(1, Math.min(20, Math.round(settings.defaultLoyaltyTarget))),
    ...(settings.supportEmail?.trim() ? { supportEmail: settings.supportEmail.trim().slice(0, 120) } : {}),
    allowNewMerchantApplications: settings.allowNewMerchantApplications,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'admin_audit_logs', logId), {
    logId,
    actorUid: admin.uid,
    actorEmail: admin.email,
    action: 'PLATFORM_SETTINGS_UPDATED',
    targetType: 'PLATFORM',
    targetId: 'config',
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platform_settings/config');
  }
}

// ---------------------------------------------------------------------------
// GEOFENCING MARKETING & MULTI-DEVICE PUSH REGISTRATION
// ---------------------------------------------------------------------------
const VALID_RADII: GeofenceRadiusM[] = [100, 250, 500, 1000, 2000];

export async function getGeofenceSettings(storeId: string): Promise<GeofenceSettingsDoc | null> {
  try {
    const snap = await getDoc(doc(db, 'stores', storeId, 'geofence_settings', 'config'));
    return snap.exists() ? (snap.data() as GeofenceSettingsDoc) : null;
  } catch {
    return null;
  }
}

export async function saveGeofenceSettings(
  storeId: string,
  actorUid: string,
  settings: Omit<GeofenceSettingsDoc, 'storeId' | 'updatedByUid' | 'updatedAt'>,
): Promise<GeofenceSettingsDoc> {
  const safeRadius: GeofenceRadiusM = VALID_RADII.includes(settings.radiusMeters)
    ? settings.radiusMeters
    : 500;
  const safeLat = Math.max(-90, Math.min(90, Number(settings.latitude) || 0));
  const safeLng = Math.max(-180, Math.min(180, Number(settings.longitude) || 0));
  const safeCooldown = Math.max(1, Math.min(168, Math.round(Number(settings.cooldownHours) || 24)));
  const safeMaxAcc = Math.max(20, Math.min(500, Math.round(Number(settings.maxAccuracyMeters) || 150)));
  const safeDays = Array.from(
    new Set(settings.openDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
  ).sort((a, b) => a - b);

  const payload = {
    storeId,
    enabled: Boolean(settings.enabled),
    marketingNotificationsEnabled: Boolean(settings.marketingNotificationsEnabled),
    latitude: Number(safeLat.toFixed(6)),
    longitude: Number(safeLng.toFixed(6)),
    radiusMeters: safeRadius,
    cooldownHours: safeCooldown,
    maxAccuracyMeters: safeMaxAcc,
    openDays: safeDays,
    openTime: /^\d{2}:\d{2}$/.test(settings.openTime) ? settings.openTime : '09:00',
    closeTime: /^\d{2}:\d{2}$/.test(settings.closeTime) ? settings.closeTime : '21:00',
    notificationTitle: settings.notificationTitle.trim().slice(0, 120) || '🌸 أنت قريب من عالم العطور!',
    notificationBody:
      settings.notificationBody.trim().slice(0, 300) || '✨ رائحتك المفضلة تنتظرك!',
    ...(settings.linkedOfferId?.trim()
      ? { linkedOfferId: settings.linkedOfferId.trim().slice(0, 128) }
      : {}),
    ...(settings.linkedProductName?.trim()
      ? { linkedProductName: settings.linkedProductName.trim().slice(0, 120) }
      : {}),
    updatedByUid: actorUid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'stores', storeId, 'geofence_settings', 'config'), payload);
    return (await getGeofenceSettings(storeId)) ?? (payload as unknown as GeofenceSettingsDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}/geofence_settings/config`);
  }
}

export async function updateCustomerGeofenceConsent(params: {
  storeId: string;
  customerUid: string;
  locationConsent: boolean;
  marketingEnabled: boolean;
}): Promise<void> {
  const path = `stores/${params.storeId}/customers/${params.customerUid}`;
  try {
    await updateDoc(doc(db, 'stores', params.storeId, 'customers', params.customerUid), {
      geofenceLocationConsent: params.locationConsent,
      marketingNotificationsEnabled: params.marketingEnabled,
      geofenceConsentUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function tryGetFcmPushToken(): Promise<string | undefined> {
  const vapidKey = (import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined)?.trim();
  if (!vapidKey || typeof window === 'undefined' || !('Notification' in window)) {
    return undefined;
  }
  if (Notification.permission !== 'granted') return undefined;
  try {
    const messagingMod = await import('firebase/messaging');
    const supported = await messagingMod.isSupported();
    if (!supported) return undefined;
    const { getApp } = await import('firebase/app');
    const messaging = messagingMod.getMessaging(getApp());
    const swReg =
      'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    const token = await messagingMod.getToken(messaging, {
      vapidKey,
      ...(swReg ? { serviceWorkerRegistration: swReg } : {}),
    });
    return token ? token.slice(0, 1024) : undefined;
  } catch {
    return undefined;
  }
}

export async function registerCustomerDevice(params: {
  storeId: string;
  customerUid: string;
  deviceId: string;
  deviceLabel: string;
  platform: 'WEB' | 'ANDROID' | 'IOS';
  pushEnabled: boolean;
  permissionState: 'granted' | 'denied' | 'default' | 'unsupported';
  pushToken?: string;
}): Promise<void> {
  const safeDeviceId = sanitizeFirestoreId(params.deviceId);
  const path = `stores/${params.storeId}/customers/${params.customerUid}/devices/${safeDeviceId}`;
  const ref = doc(
    db,
    'stores',
    params.storeId,
    'customers',
    params.customerUid,
    'devices',
    safeDeviceId,
  );
  try {
    const existing = await getDoc(ref);
    const base = {
      deviceId: safeDeviceId,
      storeId: params.storeId,
      customerUid: params.customerUid,
      deviceLabel: params.deviceLabel.trim().slice(0, 80) || 'جهاز ويب',
      platform: params.platform,
      pushEnabled: params.pushEnabled,
      permissionState: params.permissionState,
      ...(params.pushToken ? { pushToken: params.pushToken.slice(0, 1024) } : {}),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, base);
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listCustomerDevices(
  storeId: string,
  customerUid: string,
): Promise<CustomerDeviceDoc[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'stores', storeId, 'customers', customerUid, 'devices'),
        limit(20),
      ),
    );
    return snap.docs
      .map((d) => d.data() as CustomerDeviceDoc)
      .sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
  } catch {
    return [];
  }
}

export async function removeCustomerDevice(
  storeId: string,
  customerUid: string,
  deviceId: string,
): Promise<void> {
  const path = `stores/${storeId}/customers/${customerUid}/devices/${deviceId}`;
  try {
    await deleteDoc(doc(db, 'stores', storeId, 'customers', customerUid, 'devices', deviceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getCustomerGeofenceState(
  storeId: string,
  customerUid: string,
): Promise<GeofenceStateDoc | null> {
  try {
    const snap = await getDoc(doc(db, 'stores', storeId, 'geofence_state', customerUid));
    return snap.exists() ? (snap.data() as GeofenceStateDoc) : null;
  } catch {
    return null;
  }
}

export async function logGeofenceSkippedEvent(params: {
  storeId: string;
  customerUid: string;
  customerName: string;
  type: Exclude<GeofenceEventType, 'ENTER_SENT' | 'TEST_SENT'>;
  title: string;
  body: string;
  distanceM?: number;
  accuracyM?: number;
  reason: string;
}): Promise<void> {
  const eventId = sanitizeFirestoreId(`gf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  try {
    await setDoc(doc(db, 'stores', params.storeId, 'geofence_events', eventId), {
      eventId,
      storeId: params.storeId,
      customerUid: params.customerUid,
      customerName: (params.customerName || 'زبون').trim().slice(0, 80),
      type: params.type,
      ...(params.distanceM !== undefined
        ? { distanceM: Math.max(0, Math.min(100000, Math.round(params.distanceM))) }
        : {}),
      ...(params.accuracyM !== undefined
        ? { accuracyM: Math.max(0, Math.min(100000, Math.round(params.accuracyM))) }
        : {}),
      title: params.title.trim().slice(0, 120),
      body: params.body.trim().slice(0, 300),
      reason: params.reason.trim().slice(0, 250),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal diagnostic log
  }
}

/**
 * Atomic transaction that:
 * 1. Verifies server-side anti-duplicate cooldown on `geofence_state/{customerUid}`
 * 2. Updates `lastSentAt = request.time`
 * 3. Creates a personal `GEOFENCE_MARKETING` alert in `customers/{customerUid}/alerts`
 * 4. Appends an `ENTER_SENT` audit entry in `geofence_events`
 */
export async function commitGeofenceEntryNotificationAtomic(params: {
  storeId: string;
  customerUid: string;
  customerName: string;
  settings: GeofenceSettingsDoc;
  distanceM: number;
  accuracyM: number;
}): Promise<{ sent: boolean; reason?: 'COOLDOWN' | 'ERROR'; eventId?: string }> {
  const stateRef = doc(db, 'stores', params.storeId, 'geofence_state', params.customerUid);
  const eventId = sanitizeFirestoreId(`gf_in_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const alertId = sanitizeFirestoreId(`alt_gf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const eventRef = doc(db, 'stores', params.storeId, 'geofence_events', eventId);
  const alertRef = doc(
    db,
    'stores',
    params.storeId,
    'customers',
    params.customerUid,
    'alerts',
    alertId,
  );

  const safeDistance = Math.max(0, Math.min(100000, Math.round(params.distanceM)));
  const safeAccuracy = Math.max(0, Math.min(100000, Math.round(params.accuracyM)));
  const title = params.settings.notificationTitle.trim().slice(0, 120);
  const body = params.settings.notificationBody.trim().slice(0, 300);

  try {
    await runTransaction(db, async (tx) => {
      const stateSnap = await tx.get(stateRef);
      if (stateSnap.exists()) {
        const prev = stateSnap.data() as GeofenceStateDoc;
        const lastMs = prev.lastSentAt?.toMillis() ?? 0;
        const cooldownMs = Math.max(1, Math.min(168, params.settings.cooldownHours || 24)) * 3600000;
        if (lastMs > 0 && Date.now() - lastMs < cooldownMs) {
          throw new Error('COOLDOWN');
        }
      }

      tx.set(stateRef, {
        customerUid: params.customerUid,
        storeId: params.storeId,
        lastSentAt: serverTimestamp(),
        lastEventId: eventId,
        lastDistanceM: safeDistance,
        updatedAt: serverTimestamp(),
      });

      tx.set(alertRef, {
        id: alertId,
        storeId: params.storeId,
        audience: 'CUSTOMER',
        type: 'GEOFENCE_MARKETING',
        title,
        body,
        ...(params.settings.linkedOfferId ? { relatedId: params.settings.linkedOfferId } : {}),
        createdByUid: params.customerUid,
        createdAt: serverTimestamp(),
      });

      tx.set(eventRef, {
        eventId,
        storeId: params.storeId,
        customerUid: params.customerUid,
        customerName: (params.customerName || 'زبون').trim().slice(0, 80),
        type: 'ENTER_SENT',
        distanceM: safeDistance,
        accuracyM: safeAccuracy,
        title,
        body,
        ...(params.settings.linkedOfferId ? { linkedOfferId: params.settings.linkedOfferId } : {}),
        reason: `دخول النطاق (${safeDistance}م · دقة ±${safeAccuracy}م)`,
        createdAt: serverTimestamp(),
      });
    });

    return { sent: true, eventId };
  } catch (err) {
    if (err instanceof Error && err.message === 'COOLDOWN') {
      return { sent: false, reason: 'COOLDOWN' };
    }
    return { sent: false, reason: 'ERROR' };
  }
}

export async function recordTestGeofenceNotification(params: {
  storeId: string;
  actorUid: string;
  actorName: string;
  title: string;
  body: string;
  linkedOfferId?: string;
}): Promise<string> {
  const eventId = sanitizeFirestoreId(`gf_test_${Date.now()}`);
  try {
    await setDoc(doc(db, 'stores', params.storeId, 'geofence_events', eventId), {
      eventId,
      storeId: params.storeId,
      customerUid: params.actorUid,
      customerName: (params.actorName || 'التاجر').trim().slice(0, 80),
      type: 'TEST_SENT',
      distanceM: 0,
      title: params.title.trim().slice(0, 120),
      body: params.body.trim().slice(0, 300),
      ...(params.linkedOfferId?.trim() ? { linkedOfferId: params.linkedOfferId.trim().slice(0, 128) } : {}),
      reason: 'إشعار تجريبي من لوحة إعدادات Geofencing',
      createdAt: serverTimestamp(),
    });
    return eventId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${params.storeId}/geofence_events/${eventId}`);
  }
}

export async function listStoreGeofenceEvents(storeId: string): Promise<GeofenceEventDoc[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'stores', storeId, 'geofence_events'), limit(40)),
    );
    return snap.docs
      .map((d) => d.data() as GeofenceEventDoc)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  } catch {
    return [];
  }
}

export function subscribeCustomerPersonalAlerts(
  storeId: string,
  customerUid: string,
  onUpdate: (items: NotificationDoc[]) => void,
): () => void {
  const q = query(
    collection(db, 'stores', storeId, 'customers', customerUid, 'alerts'),
    limit(20),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as NotificationDoc)
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onUpdate(items);
    },
    () => {
      // Non-fatal
    },
  );
}

// ---------------------------------------------------------------------------
// CUSTOMER OFFER ORDERS
// ---------------------------------------------------------------------------
const ORDER_STATUS_LABEL_AR: Record<OfferOrderStatus, string> = {
  PENDING: 'قيد الانتظار',
  CONFIRMED: 'تم تأكيد الطلب',
  READY: 'جاهز للاستلام',
  COMPLETED: 'تم التسليم',
  CANCELLED: 'ملغي',
};

export async function createOfferOrder(params: {
  storeId: string;
  offer: OfferDoc;
  quantity: number;
  customerProfile: UserProfile;
  customerPhone?: string;
  deliveryAddress?: string;
  shortCardId?: string;
  note?: string;
}): Promise<OfferOrderDoc> {
  const safeQty = Math.max(1, Math.min(20, Math.round(Number(params.quantity) || 1)));
  const unitPrice = Number(params.offer.priceDzd);
  const totalPrice = unitPrice * safeQty;
  const orderId = sanitizeFirestoreId(`ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const cleanName = (params.customerProfile.fullName || 'زبون').trim().slice(0, 80);
  const cleanPhone = params.customerPhone?.trim().slice(0, 30);
  const cleanAddress = params.deliveryAddress?.trim().slice(0, 250);
  const cleanNote = params.note?.trim().slice(0, 300);
  const cleanTitle = params.offer.title.trim().slice(0, 120);

  const orderData = {
    orderId,
    storeId: params.storeId,
    offerId: params.offer.id,
    offerTitle: cleanTitle,
    unitPriceDzd: unitPrice,
    quantity: safeQty,
    totalPriceDzd: totalPrice,
    customerUid: params.customerProfile.uid,
    customerName: cleanName,
    ...(cleanPhone ? { customerPhone: cleanPhone } : {}),
    ...(cleanAddress ? { deliveryAddress: cleanAddress } : {}),
    ...(params.shortCardId?.trim() ? { shortCardId: params.shortCardId.trim().slice(0, 16) } : {}),
    ...(cleanNote ? { note: cleanNote } : {}),
    status: 'PENDING' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const notifId = sanitizeFirestoreId(`ntf_ord_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`);
  const notifBody = cleanAddress
    ? `${cleanName} · الكمية: ${safeQty} · الإجمالي: ${totalPrice.toLocaleString('en-US')} د.ج · التوصيل: ${cleanAddress}`
    : `${cleanName} · الكمية: ${safeQty} · الإجمالي: ${totalPrice.toLocaleString('en-US')} د.ج`;
  const notifData = {
    id: notifId,
    storeId: params.storeId,
    audience: 'STAFF' as const,
    type: 'NEW_ORDER' as const,
    title: `طلب عرض جديد: ${cleanTitle}`.slice(0, 120),
    body: notifBody.slice(0, 300),
    relatedId: orderId,
    createdByUid: params.customerProfile.uid,
    createdAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'stores', params.storeId, 'offer_orders', orderId), orderData);
  batch.set(doc(db, 'stores', params.storeId, 'notifications', notifId), notifData);

  try {
    await batch.commit();
    return orderData as unknown as OfferOrderDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${params.storeId}/offer_orders/${orderId}`);
  }
}

export function subscribeStoreOfferOrders(
  storeId: string,
  onUpdate: (items: OfferOrderDoc[]) => void,
  customerUid?: string,
): () => void {
  const baseCol = collection(db, 'stores', storeId, 'offer_orders');
  const q = customerUid
    ? query(baseCol, where('customerUid', '==', customerUid), limit(50))
    : query(baseCol, limit(100));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as OfferOrderDoc)
        .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onUpdate(items);
    },
    () => {
      // Non-fatal listener fallback
    },
  );
}

export async function updateOfferOrderStatus(params: {
  storeId: string;
  order: OfferOrderDoc;
  nextStatus: OfferOrderStatus;
  staffProfile: UserProfile;
}): Promise<void> {
  const orderRef = doc(db, 'stores', params.storeId, 'offer_orders', params.order.orderId);
  const alertId = sanitizeFirestoreId(`alt_ord_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`);
  const alertRef = doc(
    db,
    'stores',
    params.storeId,
    'customers',
    params.order.customerUid,
    'alerts',
    alertId,
  );
  const statusLabel = ORDER_STATUS_LABEL_AR[params.nextStatus];

  const batch = writeBatch(db);
  batch.update(orderRef, {
    status: params.nextStatus,
    handledByUid: params.staffProfile.uid,
    handledByName: (params.staffProfile.fullName || 'فريق المحل').trim().slice(0, 80),
    updatedAt: serverTimestamp(),
  });
  batch.set(alertRef, {
    id: alertId,
    storeId: params.storeId,
    audience: 'CUSTOMER',
    type: 'ORDER_STATUS',
    title: `تحديث طلبك: ${statusLabel}`.slice(0, 120),
    body: `${params.order.offerTitle} (×${params.order.quantity}) — ${params.order.totalPriceDzd.toLocaleString('en-US')} د.ج`.slice(0, 300),
    relatedId: params.order.orderId,
    createdByUid: params.staffProfile.uid,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `stores/${params.storeId}/offer_orders/${params.order.orderId}`,
    );
  }
}

export async function cancelOfferOrderByCustomer(storeId: string, orderId: string): Promise<void> {
  const path = `stores/${storeId}/offer_orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'stores', storeId, 'offer_orders', orderId), {
      status: 'CANCELLED',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
