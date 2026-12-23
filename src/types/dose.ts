import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'CUSTOMER' | 'MERCHANT' | 'EMPLOYEE' | 'SUPER_ADMIN';
export type AccountStatus = 'ACTIVE' | 'PENDING_APPROVAL' | 'REJECTED' | 'SUSPENDED';
export type StoreStatus = 'PENDING_APPROVAL' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED';
export type EmployeeStatus = 'ACTIVE' | 'SUSPENDED';
export type InviteStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED';
export type CardStatus = 'ACTIVE' | 'SUSPENDED';
export type AppLang = 'ar' | 'fr' | 'en';
export type AppTheme = 'dark' | 'light';
export type TransactionType = 'PURCHASE' | 'REWARD_REDEEM' | 'REVERSAL';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  photoUrl?: string;
  role: UserRole;
  accountStatus: AccountStatus;
  storeId?: string;
  rejectionReason?: string;
  preferredLang: AppLang;
  preferredTheme: AppTheme;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StoreDoc {
  storeId: string;
  ownerUid: string;
  name: string;
  ownerName: string;
  logoUrl?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  workingHours?: string;
  status: StoreStatus;
  rejectionReason?: string;
  loyaltyRequiredPurchases: number;
  loyaltyRewardTitle: string;
  loyaltyTerms?: string;
  joinCode: string;
  totalSalesCount: number;
  totalCustomersCount: number;
  totalLoyaltyOpsCount: number;
  totalRewardsIssued: number;
  totalRewardsRedeemed: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface EmployeeDoc {
  employeeUid: string;
  storeId: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  status: EmployeeStatus;
  canSell: boolean;
  canRedeem: boolean;
  canScanStock: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface EmployeeInviteDoc {
  inviteId: string;
  storeId: string;
  storeName: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  canSell: boolean;
  canRedeem: boolean;
  canScanStock: boolean;
  status: InviteStatus;
  createdByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CustomerCardDoc {
  customerUid: string;
  storeId: string;
  fullName: string;
  photoUrl?: string;
  shortCardId: string;
  qrTokenHash: string;
  eligiblePurchases: number;
  loyaltyBottleVolumesMl: number[];
  rewardsAvailable: number;
  rewardsRedeemedTotal: number;
  lifetimePurchases: number;
  status: CardStatus;
  geofenceLocationConsent?: boolean;
  marketingNotificationsEnabled?: boolean;
  geofenceConsentUpdatedAt?: Timestamp;
  joinedAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PrivateCardSecretDoc {
  storeId: string;
  customerUid: string;
  qrToken: string;
  qrTokenHash: string;
  shortCardId: string;
  createdAt?: Timestamp;
}

export interface QrTokenIndexDoc {
  tokenHash: string;
  storeId: string;
  customerUid: string;
  shortCardId: string;
  status: 'ACTIVE' | 'REVOKED';
  createdAt?: Timestamp;
}

export interface ProductDoc {
  id: string;
  storeId: string;
  name: string;
  scentNotes: string;
  barcode: string;
  stockMl: number;
  minStockAlertMl: number;
  imageUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProductPricingDoc {
  productId: string;
  storeId: string;
  costPricePerMlDzd: number;
  sellingPricePerMlDzd: number;
  updatedAt?: Timestamp;
}

export interface BottleSizeDoc {
  id: string;
  storeId: string;
  volumeMl: number;
  labelAr: string;
  barcode: string;
  sellingPriceDzd?: number;
  concentrationPercent?: number;
}

export interface OfferDoc {
  id: string;
  storeId: string;
  title: string;
  description: string;
  scentNotes?: string;
  priceDzd: number;
  imageUrl?: string;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type NotificationAudience = 'CUSTOMER' | 'STAFF';
export type NotificationType =
  | 'NEW_OFFER'
  | 'LOW_STOCK'
  | 'GEOFENCE_MARKETING'
  | 'NEW_ORDER'
  | 'ORDER_STATUS';

export interface NotificationDoc {
  id: string;
  storeId: string;
  audience: NotificationAudience;
  type: NotificationType;
  title: string;
  body: string;
  relatedId?: string;
  stockMl?: number;
  createdByUid: string;
  createdAt?: Timestamp;
}

export type OfferOrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED';

export interface OfferOrderDoc {
  orderId: string;
  storeId: string;
  offerId: string;
  offerTitle: string;
  unitPriceDzd: number;
  quantity: number;
  totalPriceDzd: number;
  customerUid: string;
  customerName: string;
  customerPhone?: string;
  deliveryAddress?: string;
  shortCardId?: string;
  note?: string;
  status: OfferOrderStatus;
  handledByUid?: string;
  handledByName?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type GeofenceRadiusM = 100 | 250 | 500 | 1000 | 2000;

export interface GeofenceSettingsDoc {
  storeId: string;
  enabled: boolean;
  marketingNotificationsEnabled: boolean;
  latitude: number;
  longitude: number;
  radiusMeters: GeofenceRadiusM;
  cooldownHours: number;
  maxAccuracyMeters: number;
  openDays: number[];
  openTime: string;
  closeTime: string;
  notificationTitle: string;
  notificationBody: string;
  linkedOfferId?: string;
  linkedProductName?: string;
  updatedByUid: string;
  updatedAt?: Timestamp;
}

export interface CustomerDeviceDoc {
  deviceId: string;
  storeId: string;
  customerUid: string;
  deviceLabel: string;
  platform: 'WEB' | 'ANDROID' | 'IOS';
  pushToken?: string;
  pushEnabled: boolean;
  permissionState: 'granted' | 'denied' | 'default' | 'unsupported';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GeofenceStateDoc {
  customerUid: string;
  storeId: string;
  lastSentAt?: Timestamp;
  lastEventId?: string;
  lastDistanceM?: number;
  updatedAt?: Timestamp;
}

export type GeofenceEventType =
  | 'ENTER_SENT'
  | 'TEST_SENT'
  | 'SKIPPED_COOLDOWN'
  | 'SKIPPED_CLOSED'
  | 'SKIPPED_ACCURACY'
  | 'ERROR';

export interface GeofenceEventDoc {
  eventId: string;
  storeId: string;
  customerUid: string;
  customerName: string;
  type: GeofenceEventType;
  distanceM?: number;
  accuracyM?: number;
  title: string;
  body: string;
  linkedOfferId?: string;
  reason?: string;
  createdAt?: Timestamp;
}

export interface LoyaltyTxDoc {
  txId: string;
  storeId: string;
  customerUid: string;
  customerName: string;
  shortCardId: string;
  staffUid: string;
  staffName: string;
  staffRole: 'MERCHANT' | 'EMPLOYEE' | 'SUPER_ADMIN';
  type: TransactionType;
  productId?: string;
  productName?: string;
  volumeMl?: number;
  bottleSizeBarcode?: string;
  salePriceDzd?: number;
  concentrationPercent?: number;
  deductedOilMl?: number;
  isFreeGift: boolean;
  eligibleBefore: number;
  eligibleAfter: number;
  rewardsBefore: number;
  rewardsAfter: number;
  reversedTxId?: string;
  reversalReason?: string;
  createdAt?: Timestamp;
}

export interface PurchaseLogDoc {
  id: string;
  storeId: string;
  productId: string;
  productName: string;
  volumeMl: number;
  costPerMlDzd: number;
  totalCostDzd: number;
  supplierName: string;
  createdAt?: Timestamp;
}

export interface PlatformSettingsDoc {
  platformName: string;
  defaultLoyaltyTarget: number;
  supportEmail?: string;
  allowNewMerchantApplications: boolean;
  updatedAt?: Timestamp;
}

export interface AdminAuditLogDoc {
  logId: string;
  actorUid: string;
  actorEmail?: string;
  action: string;
  targetType: 'STORE' | 'USER' | 'TRANSACTION' | 'PLATFORM';
  targetId: string;
  reason?: string;
  createdAt?: Timestamp;
}

export interface VerifiedQrPayload {
  tokenHash: string;
  store: StoreDoc;
  card: CustomerCardDoc;
  averageVolumeMl: number;
  remainingForReward: number;
}
