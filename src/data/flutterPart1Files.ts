export interface FlutterCodeFile {
  id: string;
  path: string;
  titleAr: string;
  layer:
    | 'إعداد المشروع'
    | 'النواة والثيم'
    | 'النماذج (Models)'
    | 'خدمات Firebase'
    | 'مصادقة Google والهاتف (Auth)'
    | 'واجهة التاجر (Merchant)'
    | 'واجهة الزبون (Customer)'
    | 'قواعد الأمان (Security)';
  language: 'dart' | 'yaml' | 'rules';
  summaryAr: string;
  content: string;
}

export const FLUTTER_PART1_FILES: FlutterCodeFile[] = [
  {
    id: 'pubspec',
    path: 'pubspec.yaml',
    titleAr: 'إعدادات الحزم والاعتماديات',
    layer: 'إعداد المشروع',
    language: 'yaml',
    summaryAr: 'اعتماديات Flutter و Firebase (Auth, Firestore, Storage) و الماسح الضوئي و QR وخط Cairo.',
    content: `name: perfume_refill_shop
description: تطبيق محل تعبئة العطور الفاخرة - يربط صاحب المحل بالزبائن بنظام الولاء 5+1.
publish_to: "none"
version: 1.0.0+1

environment:
  sdk: ">=3.3.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter
  flutter_localizations:
    sdk: flutter

  # Firebase Core, Auth (Google Sign-In), Firestore & Storage
  firebase_core: ^3.6.0
  firebase_auth: ^5.3.1
  google_sign_in: ^6.2.1
  cloud_firestore: ^5.4.4
  firebase_storage: ^12.3.2

  # State Management, Preferences & UI Typography
  provider: ^6.1.2
  shared_preferences: ^2.3.2
  google_fonts: ^6.2.1
  intl: ^0.19.0
  cached_network_image: ^3.4.1

  # Merchant Scanner, Customer Loyalty QR & Offer Image Picker
  mobile_scanner: ^6.0.2
  qr_flutter: ^4.1.0
  image_picker: ^1.1.2

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
`,
  },
  {
    id: 'app_theme',
    path: 'lib/core/theme/app_theme.dart',
    titleAr: 'الثيم الفاخر وألوان الفحم والذهب',
    layer: 'النواة والثيم',
    language: 'dart',
    summaryAr: 'تعريف Deep Charcoal #12141D و Warm Gold #D4AF37 و Off-White #F8F9FA مع خط Cairo.',
    content: `import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  AppTheme._();

  static const Color deepCharcoal = Color(0xFF12141D);
  static const Color surfaceCharcoal = Color(0xFF191C28);
  static const Color elevatedCharcoal = Color(0xFF212536);
  static const Color pureWhite = Color(0xFFFFFFFF);
  static const Color lightSurface = Color(0xFFF3F4F8);
  static const Color lightBorder = Color(0xFFE2E5EE);
  static const Color lightMuted = Color(0xFF5A6075);
  static const Color warmGold = Color(0xFFD4AF37);
  static const Color mutedGold = Color(0xFFB59024);
  static const Color offWhite = Color(0xFFF8F9FA);
  static const Color softGray = Color(0xFFA0A5B8);
  static const Color errorCrimson = Color(0xFFE05260);
  static const Color successEmerald = Color(0xFF2EB872);

  static bool isDark(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark;

  static Color cardSurface(BuildContext context) =>
      isDark(context) ? surfaceCharcoal : pureWhite;

  static Color mutedText(BuildContext context) =>
      isDark(context) ? softGray : lightMuted;

  static Color subtleBorder(BuildContext context) =>
      isDark(context) ? const Color(0x22F8F9FA) : lightBorder;

  static ThemeData get luxuryDarkTheme {
    final baseTextTheme = GoogleFonts.cairoTextTheme(
      ThemeData.dark().textTheme,
    ).apply(
      bodyColor: offWhite,
      displayColor: offWhite,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      scaffoldBackgroundColor: deepCharcoal,
      primaryColor: warmGold,
      colorScheme: const ColorScheme.dark(
        primary: warmGold,
        onPrimary: deepCharcoal,
        secondary: mutedGold,
        onSecondary: deepCharcoal,
        surface: surfaceCharcoal,
        onSurface: offWhite,
        error: errorCrimson,
        onError: offWhite,
      ),
      textTheme: baseTextTheme.copyWith(
        headlineMedium: baseTextTheme.headlineMedium?.copyWith(
          fontWeight: FontWeight.w700,
          color: offWhite,
        ),
        titleLarge: baseTextTheme.titleLarge?.copyWith(
          fontWeight: FontWeight.w700,
          color: offWhite,
        ),
        titleMedium: baseTextTheme.titleMedium?.copyWith(
          fontWeight: FontWeight.w600,
          color: offWhite,
        ),
        bodyLarge: baseTextTheme.bodyLarge?.copyWith(
          fontSize: 15,
          height: 1.6,
          color: offWhite,
        ),
        bodyMedium: baseTextTheme.bodyMedium?.copyWith(
          fontSize: 13.5,
          height: 1.55,
          color: softGray,
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: deepCharcoal,
        foregroundColor: offWhite,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        titleTextStyle: GoogleFonts.cairo(
          fontSize: 18,
          fontWeight: FontWeight.w700,
          color: offWhite,
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: warmGold,
          foregroundColor: deepCharcoal,
          elevation: 0,
          minimumSize: const Size(double.infinity, 52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: GoogleFonts.cairo(
            fontSize: 15,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: warmGold,
          side: const BorderSide(color: warmGold, width: 1.2),
          minimumSize: const Size(double.infinity, 50),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: GoogleFonts.cairo(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: surfaceCharcoal,
        hintStyle: GoogleFonts.cairo(color: softGray, fontSize: 14),
        labelStyle: GoogleFonts.cairo(color: softGray, fontSize: 14),
        contentPadding: const EdgeInsetsDirectional.symmetric(
          horizontal: 18,
          vertical: 16,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0x22F8F9FA)),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: Color(0x22F8F9FA)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: warmGold, width: 1.4),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: errorCrimson, width: 1.2),
        ),
      ),
    );
  }

  static ThemeData get luxuryLightTheme {
    final baseTextTheme = GoogleFonts.cairoTextTheme(
      ThemeData.light().textTheme,
    ).apply(
      bodyColor: deepCharcoal,
      displayColor: deepCharcoal,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: offWhite,
      primaryColor: mutedGold,
      colorScheme: const ColorScheme.light(
        primary: mutedGold,
        onPrimary: pureWhite,
        secondary: warmGold,
        onSecondary: deepCharcoal,
        surface: pureWhite,
        onSurface: deepCharcoal,
        error: errorCrimson,
        onError: pureWhite,
      ),
      textTheme: baseTextTheme.copyWith(
        headlineMedium: baseTextTheme.headlineMedium?.copyWith(
          fontWeight: FontWeight.w700,
          color: deepCharcoal,
        ),
        titleLarge: baseTextTheme.titleLarge?.copyWith(
          fontWeight: FontWeight.w700,
          color: deepCharcoal,
        ),
        titleMedium: baseTextTheme.titleMedium?.copyWith(
          fontWeight: FontWeight.w600,
          color: deepCharcoal,
        ),
        bodyLarge: baseTextTheme.bodyLarge?.copyWith(
          fontSize: 15,
          height: 1.6,
          color: deepCharcoal,
        ),
        bodyMedium: baseTextTheme.bodyMedium?.copyWith(
          fontSize: 13.5,
          height: 1.55,
          color: lightMuted,
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: pureWhite,
        foregroundColor: deepCharcoal,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: true,
        titleTextStyle: GoogleFonts.cairo(
          fontSize: 18,
          fontWeight: FontWeight.w700,
          color: deepCharcoal,
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: warmGold,
          foregroundColor: deepCharcoal,
          elevation: 0,
          minimumSize: const Size(double.infinity, 52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: GoogleFonts.cairo(
            fontSize: 15,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: mutedGold,
          side: const BorderSide(color: mutedGold, width: 1.2),
          minimumSize: const Size(double.infinity, 50),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: GoogleFonts.cairo(
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: pureWhite,
        hintStyle: GoogleFonts.cairo(color: lightMuted, fontSize: 14),
        labelStyle: GoogleFonts.cairo(color: lightMuted, fontSize: 14),
        contentPadding: const EdgeInsetsDirectional.symmetric(
          horizontal: 18,
          vertical: 16,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: lightBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: lightBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: mutedGold, width: 1.4),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: errorCrimson, width: 1.2),
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'firebase_error_mapper',
    path: 'lib/core/utils/firebase_error_mapper.dart',
    titleAr: 'معالج أخطاء Google Sign-In و Firestore بالعربية',
    layer: 'النواة والثيم',
    language: 'dart',
    summaryAr: 'تحويل رموز أخطاء الدخول عبر Google و Firebase Auth و Firestore إلى رسائل واضحة للمستخدم.',
    content: `import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/services.dart';

class AppFirebaseException implements Exception {
  final String code;
  final String message;

  const AppFirebaseException({
    required this.code,
    required this.message,
  });

  @override
  String toString() => message;
}

class FirebaseErrorMapper {
  FirebaseErrorMapper._();

  static AppFirebaseException map(Object error) {
    if (error is AppFirebaseException) return error;

    if (error is FirebaseAuthException) {
      return AppFirebaseException(
        code: error.code,
        message: _mapAuthCode(error.code),
      );
    }

    if (error is PlatformException) {
      return AppFirebaseException(
        code: error.code,
        message: _mapGooglePlatformCode(error.code),
      );
    }

    if (error is FirebaseException) {
      return AppFirebaseException(
        code: error.code,
        message: _mapFirestoreCode(error.code),
      );
    }

    return const AppFirebaseException(
      code: 'unknown',
      message: 'حدث خطأ غير متوقع، يرجى التأكد من اتصالك والمحاولة مجدداً.',
    );
  }

  static String _mapAuthCode(String code) {
    switch (code) {
      case 'google-sign-in-cancelled':
      case 'popup-closed-by-user':
        return 'تم إلغاء تسجيل الدخول عبر حساب Google.';
      case 'user-not-found':
      case 'wrong-password':
      case 'invalid-credential':
        return 'رقم الهاتف أو كلمة السر غير صحيحة، يرجى التحقق والمحاولة مجدداً.';
      case 'email-already-in-use':
        return 'رقم الهاتف هذا مسجل مسبقاً، يمكنك تسجيل الدخول مباشرة.';
      case 'weak-password':
        return 'كلمة السر ضعيفة جداً، يجب أن تتكون من 6 أحرف على الأقل.';
      case 'invalid-email':
        return 'صيغة رقم الهاتف غير صالحة، يرجى إدخال رقم هاتف صحيح.';
      case 'account-exists-with-different-credential':
        return 'هذا الحساب مرتبط بطريقة تسجيل دخول مختلفة.';
      case 'operation-not-allowed':
        return 'طريقة تسجيل الدخول المطلوبة غير مفعّلة في إعدادات Firebase.';
      case 'too-many-requests':
        return 'تم تسجيل محاولات متكررة كثيرة، يرجى الانتظار قليلاً ثم المحاولة.';
      case 'network-request-failed':
        return 'لا يوجد اتصال بالإنترنت، يرجى التحقق من الشبكة.';
      case 'user-disabled':
        return 'تم تجميد هذا الحساب، يرجى مراجعة إدارة المحل.';
      default:
        return 'تعذر إتمام تسجيل الدخول، يرجى المحاولة لاحقاً.';
    }
  }

  static String _mapGooglePlatformCode(String code) {
    switch (code) {
      case 'sign_in_canceled':
        return 'تم إلغاء تسجيل الدخول عبر حساب Google.';
      case 'network_error':
        return 'لا يوجد اتصال بالإنترنت، يرجى التحقق من الشبكة.';
      case 'sign_in_failed':
        return 'فشل الاتصال بخدمات Google Play، تأكد من تحديث خدمات Google على جهازك.';
      default:
        return 'حدث خطأ أثناء اختيار حساب Google، يرجى إعادة المحاولة.';
    }
  }

  static String _mapFirestoreCode(String code) {
    switch (code) {
      case 'permission-denied':
        return 'ليس لديك الصلاحية اللازمة لتنفيذ هذه العملية.';
      case 'unavailable':
        return 'الخدمة غير متاحة حالياً، يرجى التحقق من اتصال الإنترنت.';
      case 'not-found':
        return 'السجل المطلوب غير موجود في قاعدة البيانات.';
      default:
        return 'تعذر مزامنة البيانات مع الخادم، يرجى إعادة المحاولة.';
    }
  }
}
`,
  },
  {
    id: 'user_model',
    path: 'lib/models/user_model.dart',
    titleAr: 'نموذج المستخدم UserModel (صاحب المحل / الموظف / الزبون)',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'تمثيل أدوار النظام الثلاثة (merchant, employee, customer) وصلاحية الاطلاع على المداخيل وعداد الولاء 5+1.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

enum UserRole {
  merchant,
  employee,
  customer;

  static UserRole fromString(String? value) {
    if (value == 'merchant') return UserRole.merchant;
    if (value == 'employee') return UserRole.employee;
    return UserRole.customer;
  }

  String get labelAr {
    switch (this) {
      case UserRole.merchant:
        return 'صاحب المحل';
      case UserRole.employee:
        return 'موظف المحل';
      case UserRole.customer:
        return 'زبون مميز';
    }
  }
}

class UserModel {
  final String uid;
  final String email;
  final String? phoneNumber;
  final String fullName;
  final String? photoUrl;
  final UserRole role;
  final int loyaltyCount;
  final List<int> loyaltyBottleVolumesMl;
  final DateTime createdAt;

  const UserModel({
    required this.uid,
    required this.email,
    this.phoneNumber,
    required this.fullName,
    this.photoUrl,
    required this.role,
    required this.loyaltyCount,
    this.loyaltyBottleVolumesMl = const <int>[],
    required this.createdAt,
  });

  bool get isMerchant => role == UserRole.merchant;
  bool get isEmployee => role == UserRole.employee;
  bool get isStaff => isMerchant || isEmployee;
  bool get canViewRevenue => isMerchant;
  bool get isEligibleForFreeBottle => loyaltyCount >= 5;

  /// متوسط أحجام القارورات الـ 5 المشتراة (يُعرض لصاحب المحل والموظف فقط)
  double get exactAverageFreeBottleMl {
    if (loyaltyBottleVolumesMl.isEmpty) return 0.0;
    final total = loyaltyBottleVolumesMl.fold<int>(0, (sum, v) => sum + v);
    return total / loyaltyBottleVolumesMl.length;
  }

  /// حجم القارورة المجانية المحسوب من متوسط القارورات المشتراة بالملل
  int get calculatedFreeBottleMl {
    if (loyaltyBottleVolumesMl.isEmpty) return 30;
    return exactAverageFreeBottleMl.round().clamp(5, 200);
  }

  factory UserModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    final ts = data['createdAt'] as Timestamp?;
    final rawVolumes = (data['loyaltyBottleVolumesMl'] as List?) ?? const [];
    final volumes = rawVolumes
        .whereType<num>()
        .map((n) => n.toInt().clamp(5, 200))
        .take(5)
        .toList(growable: false);
    return UserModel(
      uid: doc.id,
      email: (data['email'] ?? '') as String,
      phoneNumber: data['phoneNumber'] as String?,
      fullName: (data['fullName'] ?? 'زبون Dose') as String,
      photoUrl: data['photoUrl'] as String?,
      role: UserRole.fromString(data['role'] as String?),
      loyaltyCount: ((data['loyaltyCount'] ?? 0) as num).toInt().clamp(0, 5),
      loyaltyBottleVolumesMl: volumes,
      createdAt: ts?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'uid': uid,
        'email': email,
        if (phoneNumber != null && phoneNumber!.trim().isNotEmpty)
          'phoneNumber': phoneNumber!.trim(),
        'fullName': fullName,
        'photoUrl': photoUrl,
        'role': role.name,
        'loyaltyCount': loyaltyCount,
        'loyaltyBottleVolumesMl': loyaltyBottleVolumesMl,
        'createdAt': FieldValue.serverTimestamp(),
      };

  UserModel copyWith({
    String? phoneNumber,
    String? fullName,
    String? photoUrl,
    UserRole? role,
    int? loyaltyCount,
    List<int>? loyaltyBottleVolumesMl,
  }) {
    return UserModel(
      uid: uid,
      email: email,
      phoneNumber: phoneNumber ?? this.phoneNumber,
      fullName: fullName ?? this.fullName,
      photoUrl: photoUrl ?? this.photoUrl,
      role: role ?? this.role,
      loyaltyCount: loyaltyCount ?? this.loyaltyCount,
      loyaltyBottleVolumesMl:
          loyaltyBottleVolumesMl ?? this.loyaltyBottleVolumesMl,
      createdAt: createdAt,
    );
  }
}
`,
  },
  {
    id: 'product_model',
    path: 'lib/models/product_model.dart',
    titleAr: 'نموذج العطر والمخزون بالملل ProductModel',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'بيانات العطر والباركود وسعر الشراء والبيع للـ 1 ملل وحجم المخزون غير المحدود بالملل (ml).',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

class ProductModel {
  final String id;
  final String name;
  final String scentNotes;
  final String barcode;
  final double sellingPricePerMlDzd;
  final double costPricePerMlDzd;
  final int stockMl;
  final int minStockAlertMl;
  final DateTime updatedAt;

  const ProductModel({
    required this.id,
    required this.name,
    required this.scentNotes,
    required this.barcode,
    required this.sellingPricePerMlDzd,
    required this.costPricePerMlDzd,
    required this.stockMl,
    required this.minStockAlertMl,
    required this.updatedAt,
  });

  bool get isLowStock => stockMl <= minStockAlertMl;
  bool get isOutOfStock => stockMl < 5;
  double get profitPerMlDzd => sellingPricePerMlDzd - costPricePerMlDzd;
  double get totalInventoryCostDzd => costPricePerMlDzd * stockMl;
  double get totalInventoryValueDzd => sellingPricePerMlDzd * stockMl;

  double sellingPriceForVolume(int volumeMl) => sellingPricePerMlDzd * volumeMl;
  double costPriceForVolume(int volumeMl) => costPricePerMlDzd * volumeMl;
  double profitForVolume(int volumeMl) => profitPerMlDzd * volumeMl;

  factory ProductModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    final ts = data['updatedAt'] as Timestamp?;
    return ProductModel(
      id: doc.id,
      name: (data['name'] ?? '') as String,
      scentNotes: (data['scentNotes'] ?? '') as String,
      barcode: (data['barcode'] ?? '') as String,
      sellingPricePerMlDzd:
          ((data['sellingPricePerMlDzd'] ?? data['sellingPriceDzd'] ?? 0) as num)
              .toDouble(),
      costPricePerMlDzd:
          ((data['costPricePerMlDzd'] ?? data['costPriceDzd'] ?? 0) as num)
              .toDouble(),
      stockMl: ((data['stockMl'] ?? data['stockQuantity'] ?? 0) as num).toInt(),
      minStockAlertMl:
          ((data['minStockAlertMl'] ?? data['minStockAlert'] ?? 250) as num)
              .toInt(),
      updatedAt: ts?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'name': name.trim(),
        'scentNotes': scentNotes.trim(),
        'barcode': barcode.trim(),
        'sellingPricePerMlDzd': sellingPricePerMlDzd,
        'costPricePerMlDzd': costPricePerMlDzd,
        'stockMl': stockMl,
        'minStockAlertMl': minStockAlertMl,
        'updatedAt': FieldValue.serverTimestamp(),
      };
}
`,
  },
  {
    id: 'bottle_size_model',
    path: 'lib/models/bottle_size_model.dart',
    titleAr: 'نموذج أحجام القارورات وباركوداتها BottleSizeModel',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'ربط كل حجم قارورة (من 5 ملل حتى 200 ملل) بباركود مخصص لتحديد الحجم المباع تلقائياً عند المسح.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

class BottleSizeModel {
  static const int minVolumeMl = 5;
  static const int maxVolumeMl = 200;

  final String id;
  final int volumeMl;
  final String labelAr;
  final String barcode;
  final DateTime updatedAt;

  const BottleSizeModel({
    required this.id,
    required this.volumeMl,
    required this.labelAr,
    required this.barcode,
    required this.updatedAt,
  });

  bool get isValidVolume =>
      volumeMl >= minVolumeMl && volumeMl <= maxVolumeMl;

  factory BottleSizeModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    final ts = data['updatedAt'] as Timestamp?;
    final vol = ((data['volumeMl'] ?? 30) as num).toInt();
    return BottleSizeModel(
      id: doc.id,
      volumeMl: vol,
      labelAr: (data['labelAr'] ?? 'قارورة \$vol ملل') as String,
      barcode: (data['barcode'] ?? '') as String,
      updatedAt: ts?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'volumeMl': volumeMl,
        'labelAr': labelAr.trim().isNotEmpty ? labelAr.trim() : 'قارورة \$volumeMl ملل',
        'barcode': barcode.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      };
}
`,
  },
  {
    id: 'offer_model',
    path: 'lib/models/offer_model.dart',
    titleAr: 'نموذج العروض اليومية OfferModel',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'تمثيل العروض اليومية والزيوت العطرية الجديدة مع صورة Firebase Storage وحالة التفعيل.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

class OfferModel {
  final String id;
  final String title;
  final String description;
  final double priceDzd;
  final String imageUrl;
  final bool isActive;
  final DateTime createdAt;

  const OfferModel({
    required this.id,
    required this.title,
    required this.description,
    required this.priceDzd,
    required this.imageUrl,
    required this.isActive,
    required this.createdAt,
  });

  factory OfferModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    final ts = data['createdAt'] as Timestamp?;
    return OfferModel(
      id: doc.id,
      title: (data['title'] ?? '') as String,
      description: (data['description'] ?? '') as String,
      priceDzd: ((data['priceDzd'] ?? 0) as num).toDouble(),
      imageUrl: (data['imageUrl'] ?? '') as String,
      isActive: (data['isActive'] ?? true) as bool,
      createdAt: ts?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'title': title.trim(),
        'description': description.trim(),
        'priceDzd': priceDzd,
        'imageUrl': imageUrl,
        'isActive': isActive,
        'createdAt': FieldValue.serverTimestamp(),
      };
}
`,
  },
  {
    id: 'sale_model',
    path: 'lib/models/sale_model.dart',
    titleAr: 'نموذج المبيعات وسجل الزبون SaleModel',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'تسجيل مبيعات التعبئة بالملل (5 إلى 200 ملل) وباركود الحجم والهدية المجانية وربطها بسجل الزبون.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

class SaleModel {
  final String id;
  final String productId;
  final String productName;
  final String barcode;
  final int volumeMl;
  final String bottleSizeBarcode;
  final String? customerUid;
  final double amountDzd;
  final bool isFreeGift;
  final DateTime createdAt;

  const SaleModel({
    required this.id,
    required this.productId,
    required this.productName,
    required this.barcode,
    required this.volumeMl,
    required this.bottleSizeBarcode,
    this.customerUid,
    required this.amountDzd,
    required this.isFreeGift,
    required this.createdAt,
  });

  factory SaleModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    final ts = data['createdAt'] as Timestamp?;
    return SaleModel(
      id: doc.id,
      productId: (data['productId'] ?? '') as String,
      productName: (data['productName'] ?? '') as String,
      barcode: (data['barcode'] ?? '') as String,
      volumeMl: ((data['volumeMl'] ?? 0) as num).toInt(),
      bottleSizeBarcode: (data['bottleSizeBarcode'] ?? '') as String,
      customerUid: data['customerUid'] as String?,
      amountDzd: ((data['amountDzd'] ?? 0) as num).toDouble(),
      isFreeGift: (data['isFreeGift'] ?? false) as bool,
      createdAt: ts?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'productId': productId,
        'productName': productName,
        'barcode': barcode,
        'volumeMl': volumeMl,
        'bottleSizeBarcode': bottleSizeBarcode,
        'customerUid': customerUid,
        'amountDzd': isFreeGift ? 0.0 : amountDzd,
        'isFreeGift': isFreeGift,
        'createdAt': FieldValue.serverTimestamp(),
      };
}
`,
  },
  {
    id: 'purchase_model',
    path: 'lib/models/purchase_model.dart',
    titleAr: 'نموذج مشتريات وتوريدات العطور PurchaseModel',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'توثيق كميات العطور المشتراة بالملل وتكلفتها الإجمالية لإصدار التقارير اليومية والشهرية والسنوية لصاحب المحل.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

class PurchaseModel {
  final String id;
  final String productId;
  final String productName;
  final int volumeMl;
  final double costPerMlDzd;
  final double totalCostDzd;
  final String supplierName;
  final DateTime createdAt;

  const PurchaseModel({
    required this.id,
    required this.productId,
    required this.productName,
    required this.volumeMl,
    required this.costPerMlDzd,
    required this.totalCostDzd,
    required this.supplierName,
    required this.createdAt,
  });

  factory PurchaseModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    final ts = data['createdAt'] as Timestamp?;
    return PurchaseModel(
      id: doc.id,
      productId: (data['productId'] ?? '') as String,
      productName: (data['productName'] ?? '') as String,
      volumeMl: ((data['volumeMl'] ?? 0) as num).toInt(),
      costPerMlDzd: ((data['costPerMlDzd'] ?? 0) as num).toDouble(),
      totalCostDzd: ((data['totalCostDzd'] ?? 0) as num).toDouble(),
      supplierName: (data['supplierName'] ?? 'توريد مخزون') as String,
      createdAt: ts?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'productId': productId,
        'productName': productName,
        'volumeMl': volumeMl,
        'costPerMlDzd': costPerMlDzd,
        'totalCostDzd': totalCostDzd,
        'supplierName': supplierName.trim().isNotEmpty
            ? supplierName.trim()
            : 'توريد مخزون',
        'createdAt': FieldValue.serverTimestamp(),
      };
}
`,
  },
  {
    id: 'store_contact_model',
    path: 'lib/models/store_contact_model.dart',
    titleAr: 'نموذج معلومات التواصل الخاصة بصاحب المحل',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'تمثيل بيانات التواصل الخاصة بصاحب المحل (الاسم، الهاتف، واتساب، البريد، العنوان، وساعات العمل).',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

class StoreContactModel {
  final String shopName;
  final String ownerName;
  final String phone;
  final String whatsapp;
  final String email;
  final String address;
  final String workingHours;

  const StoreContactModel({
    required this.shopName,
    required this.ownerName,
    required this.phone,
    required this.whatsapp,
    required this.email,
    required this.address,
    required this.workingHours,
  });

  factory StoreContactModel.defaults() => const StoreContactModel(
        shopName: 'Dose للتعبئة الفاخرة',
        ownerName: 'صاحب المحل',
        phone: '+213 555 12 34 56',
        whatsapp: '+213 555 12 34 56',
        email: 'contact@dose-parfum.dz',
        address: 'شارع ديدوش مراد، الجزائر العاصمة',
        workingHours: '09:00 - 21:00',
      );

  factory StoreContactModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data();
    if (data == null) return StoreContactModel.defaults();
    final defaults = StoreContactModel.defaults();
    return StoreContactModel(
      shopName: ((data['shopName'] ?? defaults.shopName) as String).trim(),
      ownerName: ((data['ownerName'] ?? defaults.ownerName) as String).trim(),
      phone: ((data['phone'] ?? defaults.phone) as String).trim(),
      whatsapp: ((data['whatsapp'] ?? defaults.whatsapp) as String).trim(),
      email: ((data['email'] ?? defaults.email) as String).trim(),
      address: ((data['address'] ?? defaults.address) as String).trim(),
      workingHours:
          ((data['workingHours'] ?? defaults.workingHours) as String).trim(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'shopName': shopName.trim(),
        'ownerName': ownerName.trim(),
        'phone': phone.trim(),
        'whatsapp': whatsapp.trim(),
        'email': email.trim(),
        'address': address.trim(),
        'workingHours': workingHours.trim(),
        'updatedAt': FieldValue.serverTimestamp(),
      };
}
`,
  },
  {
    id: 'auth_service',
    path: 'lib/services/auth_service.dart',
    titleAr: 'خدمة المصادقة عبر Google وتوجيه الأدوار',
    layer: 'خدمات Firebase',
    language: 'dart',
    summaryAr: 'تسجيل الدخول بحساب Google عبر Firebase Auth، إنشاء ملف الزبون الافتراضي، وقراءة الدور من Firestore.',
    content: `import 'dart:async';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/user_model.dart';

class GoogleAuthService {
  final FirebaseAuth _auth;
  final FirebaseFirestore _firestore;
  final GoogleSignIn _googleSignIn;

  GoogleAuthService({
    FirebaseAuth? auth,
    FirebaseFirestore? firestore,
    GoogleSignIn? googleSignIn,
  })  : _auth = auth ?? FirebaseAuth.instance,
        _firestore = firestore ?? FirebaseFirestore.instance,
        _googleSignIn = googleSignIn ??
            GoogleSignIn(
              scopes: const ['email', 'profile'],
            );

  Stream<User?> get authStateChanges => _auth.authStateChanges();
  User? get currentFirebaseUser => _auth.currentUser;

  String _normalizePhoneDigits(String rawPhone) {
    final digitsOnly = rawPhone.replaceAll(RegExp(r'[^0-9]'), '');
    if (digitsOnly.length < 9 || digitsOnly.length > 15) {
      throw const AppFirebaseException(
        code: 'invalid-phone-number',
        message: 'يرجى إدخال رقم هاتف صحيح (9 أرقام على الأقل).',
      );
    }
    if (digitsOnly.startsWith('0') && digitsOnly.length == 10) {
      return '213\${digitsOnly.substring(1)}';
    }
    return digitsOnly;
  }

  String _phoneToSyntheticAuthEmail(String rawPhone) {
    final normalized = _normalizePhoneDigits(rawPhone);
    return 'p_\$normalized@phone.dose.dz';
  }

  Future<UserModel> signInWithPhoneAndPassword({
    required String phoneNumber,
    required String password,
  }) async {
    if (password.trim().length < 6) {
      throw const AppFirebaseException(
        code: 'weak-password',
        message: 'كلمة السر يجب أن تتكون من 6 أحرف على الأقل.',
      );
    }
    try {
      final cleanPhone = phoneNumber.trim();
      final authEmail = _phoneToSyntheticAuthEmail(cleanPhone);
      final cred = await _auth.signInWithEmailAndPassword(
        email: authEmail,
        password: password,
      );
      final fbUser = cred.user;
      if (fbUser == null) {
        throw const AppFirebaseException(
          code: 'user-null',
          message: 'تعذر إتمام تسجيل الدخول برقم الهاتف، يرجى المحاولة مجدداً.',
        );
      }
      return await ensureUserDocument(
        fbUser,
        fallbackPhone: cleanPhone,
      );
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<UserModel> registerWithPhoneAndPassword({
    required String fullName,
    required String phoneNumber,
    required String password,
  }) async {
    final trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      throw const AppFirebaseException(
        code: 'invalid-name',
        message: 'يرجى إدخال الاسم الكامل (حرفان على الأقل).',
      );
    }
    if (password.trim().length < 6) {
      throw const AppFirebaseException(
        code: 'weak-password',
        message: 'كلمة السر يجب أن تتكون من 6 أحرف على الأقل.',
      );
    }
    try {
      final cleanPhone = phoneNumber.trim();
      final authEmail = _phoneToSyntheticAuthEmail(cleanPhone);
      final cred = await _auth.createUserWithEmailAndPassword(
        email: authEmail,
        password: password,
      );
      final fbUser = cred.user;
      if (fbUser == null) {
        throw const AppFirebaseException(
          code: 'user-null',
          message: 'تعذر إنشاء الحساب، يرجى المحاولة مجدداً.',
        );
      }
      await fbUser.updateDisplayName(trimmedName);
      return await ensureUserDocument(
        fbUser,
        fallbackName: trimmedName,
        fallbackEmail: authEmail,
        fallbackPhone: cleanPhone,
      );
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<UserModel> signInWithGoogle() async {
    try {
      final GoogleSignInAccount? googleUser = await _googleSignIn.signIn();
      if (googleUser == null) {
        throw const AppFirebaseException(
          code: 'google-sign-in-cancelled',
          message: 'تم إلغاء تسجيل الدخول عبر حساب Google.',
        );
      }

      final GoogleSignInAuthentication googleAuth =
          await googleUser.authentication;

      final OAuthCredential credential = GoogleAuthProvider.credential(
        accessToken: googleAuth.accessToken,
        idToken: googleAuth.idToken,
      );

      final UserCredential userCred =
          await _auth.signInWithCredential(credential);
      final User? fbUser = userCred.user;

      if (fbUser == null) {
        throw const AppFirebaseException(
          code: 'user-null',
          message: 'تعذر إتمام تسجيل الدخول عبر Google، يرجى المحاولة مجدداً.',
        );
      }

      return await ensureUserDocument(
        fbUser,
        fallbackName: googleUser.displayName,
        fallbackEmail: googleUser.email,
        fallbackPhotoUrl: googleUser.photoUrl,
      );
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<UserModel> ensureUserDocument(
    User fbUser, {
    String? fallbackName,
    String? fallbackEmail,
    String? fallbackPhone,
    String? fallbackPhotoUrl,
  }) async {
    try {
      final docRef = _firestore.collection('users').doc(fbUser.uid);
      final snapshot = await docRef.get();

      if (snapshot.exists) {
        return UserModel.fromFirestore(snapshot);
      }

      final resolvedName = (fbUser.displayName?.trim().isNotEmpty ?? false)
          ? fbUser.displayName!.trim()
          : (fallbackName?.trim().isNotEmpty ?? false)
              ? fallbackName!.trim()
              : 'زبون Dose';

      final resolvedEmail = (fbUser.email?.trim().isNotEmpty ?? false)
          ? fbUser.email!.trim()
          : (fallbackEmail ?? '').trim();

      final resolvedPhone = (fallbackPhone?.trim().isNotEmpty ?? false)
          ? fallbackPhone!.trim()
          : fbUser.phoneNumber;

      final newUser = UserModel(
        uid: fbUser.uid,
        email: resolvedEmail,
        phoneNumber: resolvedPhone,
        fullName: resolvedName,
        photoUrl: fbUser.photoURL ?? fallbackPhotoUrl,
        role: UserRole.customer,
        loyaltyCount: 0,
        loyaltyBottleVolumesMl: const <int>[],
        createdAt: DateTime.now(),
      );

      await docRef.set(newUser.toFirestore());
      return newUser;
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Stream<UserModel?> watchCurrentUserProfile(String uid) {
    return _firestore
        .collection('users')
        .doc(uid)
        .snapshots()
        .map((doc) => doc.exists ? UserModel.fromFirestore(doc) : null);
  }

  Future<void> signOut() async {
    try {
      await Future.wait([
        _googleSignIn.signOut(),
        _auth.signOut(),
      ]);
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }
}
`,
  },
  {
    id: 'settings_controller',
    path: 'lib/services/settings_controller.dart',
    titleAr: 'إدارة الإعدادات (اللغة، الثيم الأسود/الأبيض، وتواصل التاجر)',
    layer: 'خدمات Firebase',
    language: 'dart',
    summaryAr: 'التحكم في تبديل اللغة (العربية، الفرنسية، الإنجليزية) ولون شاشة العرض (الأسود/الأبيض) وبث معلومات التواصل مع صاحب المحل.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/store_contact_model.dart';

enum AppLanguage {
  ar('ar', 'DZ', 'العربية'),
  fr('fr', 'FR', 'Français'),
  en('en', 'US', 'English');

  final String code;
  final String countryCode;
  final String displayName;

  const AppLanguage(this.code, this.countryCode, this.displayName);

  Locale get locale => Locale(code, countryCode);
  bool get isRtl => this == AppLanguage.ar;

  static AppLanguage fromCode(String? code) {
    for (final lang in values) {
      if (lang.code == code) return lang;
    }
    return AppLanguage.ar;
  }
}

class AppSettingsController extends ChangeNotifier {
  static const String _prefLangKey = 'app_language_code';
  static const String _prefThemeKey = 'app_theme_is_dark';

  final FirebaseFirestore _firestore;

  AppLanguage _language = AppLanguage.ar;
  ThemeMode _themeMode = ThemeMode.dark;

  AppSettingsController({FirebaseFirestore? firestore})
      : _firestore = firestore ?? FirebaseFirestore.instance;

  AppLanguage get language => _language;
  ThemeMode get themeMode => _themeMode;
  Locale get locale => _language.locale;
  TextDirection get textDirection =>
      _language.isRtl ? TextDirection.rtl : TextDirection.ltr;
  bool get isDarkTheme => _themeMode == ThemeMode.dark;

  Future<void> loadPreferences() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final langCode = prefs.getString(_prefLangKey);
      final isDark = prefs.getBool(_prefThemeKey);
      _language = AppLanguage.fromCode(langCode);
      _themeMode = (isDark ?? true) ? ThemeMode.dark : ThemeMode.light;
      notifyListeners();
    } catch (_) {
      // الاحتفاظ بالإعدادات الافتراضية عند تعذر القراءة
    }
  }

  Future<void> setLanguage(AppLanguage lang) async {
    if (_language == lang) return;
    _language = lang;
    notifyListeners();
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_prefLangKey, lang.code);
    } catch (_) {}
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    if (_themeMode == mode) return;
    _themeMode = mode;
    notifyListeners();
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool(_prefThemeKey, mode == ThemeMode.dark);
    } catch (_) {}
  }

  Stream<StoreContactModel> watchStoreContact() {
    return _firestore
        .collection('app_settings')
        .doc('store_contact')
        .snapshots()
        .map(StoreContactModel.fromFirestore)
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Future<void> updateStoreContact(StoreContactModel contact) async {
    try {
      await _firestore
          .collection('app_settings')
          .doc('store_contact')
          .set(contact.toFirestore(), SetOptions(merge: true));
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  String tr(String key) {
    final table = _localizedStrings[_language.code] ?? _localizedStrings['ar']!;
    return table[key] ?? _localizedStrings['ar']![key] ?? key;
  }

  static const Map<String, Map<String, String>> _localizedStrings = {
    'ar': {
      'settingsTitle': 'الإعدادات',
      'languageSection': 'لغة التطبيق',
      'themeSection': 'لون شاشة العرض',
      'themeDark': 'الأسود (الوضع الداكن)',
      'themeLight': 'الأبيض (الوضع الفاتح)',
      'merchantContactSection': 'معلومات التواصل الخاصة بصاحب المحل',
      'editContact': 'تعديل معلومات التواصل',
      'saveContact': 'حفظ المعلومات',
      'shopName': 'اسم المحل',
      'ownerName': 'صاحب المحل',
      'phone': 'رقم الهاتف',
      'whatsapp': 'واتساب',
      'email': 'البريد الإلكتروني',
      'address': 'عنوان المحل',
      'workingHours': 'أوقات العمل',
      'copied': 'تم نسخ المعلومة إلى الحافظة',
      'contactUpdated': 'تم تحديث معلومات التواصل بنجاح',
      'tabLoyalty': 'بطاقة الولاء',
      'tabOffers': 'العروض اليومية',
      'tabHistory': 'سجل عطوري',
      'tabSettings': 'الإعدادات',
      'tabDashboard': 'الرئيسية',
      'tabScanner': 'الماسح',
      'tabInventory': 'المخزون',
      'tabMerchantOffers': 'العروض',
      'tabReports': 'التقارير',
      'signInTitle': 'Dose للتعبئة الفاخرة',
      'signInSubtitle': 'سجّل دخولك برقم الهاتف وكلمة السر أو عبر حساب Google.',
      'loginTab': 'تسجيل الدخول',
      'registerTab': 'حساب جديد',
      'fullName': 'الاسم الكامل',
      'password': 'كلمة السر',
      'phoneSubmitLogin': 'دخول برقم الهاتف وكلمة السر',
      'phoneSubmitRegister': 'إنشاء حساب برقم الهاتف',
      'orDivider': 'أو',
      'googleSignIn': 'المتابعة عبر حساب Google',
    },
    'fr': {
      'settingsTitle': 'Paramètres',
      'languageSection': 'Langue de l’application',
      'themeSection': 'Couleur de l’écran',
      'themeDark': 'Noir (Mode sombre)',
      'themeLight': 'Blanc (Mode clair)',
      'merchantContactSection': 'Coordonnées du propriétaire',
      'editContact': 'Modifier les coordonnées',
      'saveContact': 'Enregistrer',
      'shopName': 'Nom de la boutique',
      'ownerName': 'Propriétaire',
      'phone': 'Téléphone',
      'whatsapp': 'WhatsApp',
      'email': 'E-mail',
      'address': 'Adresse',
      'workingHours': 'Horaires d’ouverture',
      'copied': 'Copié dans le presse-papiers',
      'contactUpdated': 'Coordonnées mises à jour avec succès',
      'tabLoyalty': 'Fidélité',
      'tabOffers': 'Offres',
      'tabHistory': 'Historique',
      'tabSettings': 'Paramètres',
      'tabDashboard': 'Accueil',
      'tabScanner': 'Scanner',
      'tabInventory': 'Stock',
      'tabMerchantOffers': 'Offres',
      'tabReports': 'Rapports',
      'signInTitle': 'Dose — Parfumerie',
      'signInSubtitle': 'Connectez-vous par téléphone ou avec Google.',
      'loginTab': 'Connexion',
      'registerTab': 'Nouveau compte',
      'fullName': 'Nom complet',
      'password': 'Mot de passe',
      'phoneSubmitLogin': 'Connexion par téléphone',
      'phoneSubmitRegister': 'Créer un compte',
      'orDivider': 'ou',
      'googleSignIn': 'Continuer avec Google',
    },
    'en': {
      'settingsTitle': 'Settings',
      'languageSection': 'App Language',
      'themeSection': 'Display Screen Color',
      'themeDark': 'Black (Dark Mode)',
      'themeLight': 'White (Light Mode)',
      'merchantContactSection': 'Shop Owner Contact Info',
      'editContact': 'Edit Contact Info',
      'saveContact': 'Save Info',
      'shopName': 'Shop Name',
      'ownerName': 'Shop Owner',
      'phone': 'Phone Number',
      'whatsapp': 'WhatsApp',
      'email': 'Email',
      'address': 'Store Address',
      'workingHours': 'Working Hours',
      'copied': 'Copied to clipboard',
      'contactUpdated': 'Contact info updated successfully',
      'tabLoyalty': 'Loyalty',
      'tabOffers': 'Offers',
      'tabHistory': 'History',
      'tabSettings': 'Settings',
      'tabDashboard': 'Home',
      'tabScanner': 'Scanner',
      'tabInventory': 'Stock',
      'tabMerchantOffers': 'Offers',
      'tabReports': 'Reports',
      'signInTitle': 'Dose Perfumery',
      'signInSubtitle': 'Sign in with your phone number & password or Google.',
      'loginTab': 'Sign In',
      'registerTab': 'New Account',
      'fullName': 'Full Name',
      'password': 'Password',
      'phoneSubmitLogin': 'Sign In with Phone',
      'phoneSubmitRegister': 'Create Phone Account',
      'orDivider': 'or',
      'googleSignIn': 'Continue with Google',
    },
  };
}
`,
  },
  {
    id: 'main_dart',
    path: 'lib/main.dart',
    titleAr: 'نقطة الانطلاق main.dart والتوجيه حسب الدور',
    layer: 'إعداد المشروع',
    language: 'dart',
    summaryAr: 'تهيئة Firebase وتفعيل العربية RTL والتوجيه التلقائي بعد الدخول بحساب Google إلى واجهة التاجر أو الزبون.',
    content: `import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:provider/provider.dart';

import 'core/theme/app_theme.dart';
import 'core/utils/firebase_error_mapper.dart';
import 'models/user_model.dart';
import 'screens/auth/google_login_screen.dart';
import 'screens/customer/customer_home_screen.dart';
import 'screens/merchant/merchant_home_screen.dart';
import 'services/auth_service.dart';
import 'services/settings_controller.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  await Firebase.initializeApp();
  final settingsController = AppSettingsController();
  await settingsController.loadPreferences();

  runApp(PerfumeRefillApp(settingsController: settingsController));
}

class PerfumeRefillApp extends StatelessWidget {
  final AppSettingsController settingsController;

  const PerfumeRefillApp({
    super.key,
    required this.settingsController,
  });

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider<GoogleAuthService>(
          create: (_) => GoogleAuthService(),
        ),
        ChangeNotifierProvider<AppSettingsController>.value(
          value: settingsController,
        ),
      ],
      child: Consumer<AppSettingsController>(
        builder: (context, settings, _) {
          return MaterialApp(
            title: 'Dose — تعبئة العطور الفاخرة',
            debugShowCheckedModeBanner: false,
            theme: AppTheme.luxuryLightTheme,
            darkTheme: AppTheme.luxuryDarkTheme,
            themeMode: settings.themeMode,
            locale: settings.locale,
            supportedLocales: const [
              Locale('ar', 'DZ'),
              Locale('fr', 'FR'),
              Locale('en', 'US'),
            ],
            localizationsDelegates: const [
              GlobalMaterialLocalizations.delegate,
              GlobalWidgetsLocalizations.delegate,
              GlobalCupertinoLocalizations.delegate,
            ],
            builder: (context, child) {
              return Directionality(
                textDirection: settings.textDirection,
                child: child ?? const SizedBox.shrink(),
              );
            },
            home: const RoleBasedAuthGate(),
          );
        },
      ),
    );
  }
}

class RoleBasedAuthGate extends StatelessWidget {
  const RoleBasedAuthGate({super.key});

  @override
  Widget build(BuildContext context) {
    final authService = context.read<GoogleAuthService>();

    return StreamBuilder<User?>(
      stream: authService.authStateChanges,
      builder: (context, authSnapshot) {
        if (authSnapshot.connectionState == ConnectionState.waiting) {
          return const _LuxuryGateLoader(message: 'جاري التحقق من الجلسة...');
        }

        final firebaseUser = authSnapshot.data;
        if (firebaseUser == null) {
          return const GoogleLoginScreen();
        }

        return StreamBuilder<UserModel?>(
          stream: authService.watchCurrentUserProfile(firebaseUser.uid),
          builder: (context, userSnapshot) {
            if (userSnapshot.connectionState == ConnectionState.waiting) {
              return const _LuxuryGateLoader(message: 'جاري تحميل ملفك الشخصي...');
            }

            if (userSnapshot.hasError) {
              final mapped = FirebaseErrorMapper.map(userSnapshot.error!);
              return Scaffold(
                body: Center(
                  child: Padding(
                    padding: const EdgeInsetsDirectional.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.error_outline_rounded,
                          color: AppTheme.errorCrimson,
                          size: 42,
                        ),
                        const SizedBox(height: 14),
                        Text(
                          mapped.message,
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 18),
                        ElevatedButton(
                          onPressed: () => authService.signOut(),
                          child: const Text('تسجيل الخروج والمحاولة مجدداً'),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }

            final userProfile = userSnapshot.data;
            if (userProfile == null) {
              return FutureBuilder<UserModel>(
                future: authService.ensureUserDocument(firebaseUser),
                builder: (context, ensureSnapshot) {
                  if (ensureSnapshot.hasData) {
                    return _RoleShellRouter(user: ensureSnapshot.data!);
                  }
                  if (ensureSnapshot.hasError) {
                    final mapped = FirebaseErrorMapper.map(ensureSnapshot.error!);
                    return Scaffold(
                      body: Center(
                        child: Padding(
                          padding: const EdgeInsetsDirectional.all(24),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.error_outline_rounded,
                                color: AppTheme.errorCrimson,
                                size: 42,
                              ),
                              const SizedBox(height: 14),
                              Text(mapped.message, textAlign: TextAlign.center),
                              const SizedBox(height: 18),
                              ElevatedButton(
                                onPressed: () => authService.signOut(),
                                child: const Text('إعادة المحاولة'),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  }
                  return const _LuxuryGateLoader(message: 'جاري إعداد حسابك...');
                },
              );
            }

            return _RoleShellRouter(user: userProfile);
          },
        );
      },
    );
  }
}

class _RoleShellRouter extends StatelessWidget {
  final UserModel user;

  const _RoleShellRouter({required this.user});

  @override
  Widget build(BuildContext context) {
    if (user.isStaff) {
      return MerchantHomeScreen(staffUser: user);
    }
    return CustomerHomeScreen(initialUser: user);
  }
}

class _LuxuryGateLoader extends StatelessWidget {
  final String message;

  const _LuxuryGateLoader({required this.message});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const CircularProgressIndicator(color: AppTheme.warmGold),
            const SizedBox(height: 18),
            Text(message, style: Theme.of(context).textTheme.bodyMedium),
          ],
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'google_login_screen',
    path: 'lib/screens/auth/google_login_screen.dart',
    titleAr: 'شاشة تسجيل الدخول (رقم الهاتف وكلمة السر + Google)',
    layer: 'مصادقة Google والهاتف (Auth)',
    language: 'dart',
    summaryAr: 'واجهة دخول فاخرة تدعم تسجيل الدخول أو إنشاء حساب برقم الهاتف وكلمة السر، بالإضافة إلى المتابعة عبر حساب Google.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../services/auth_service.dart';
import '../../services/settings_controller.dart';
import '../shared/settings_screen.dart';

class GoogleLoginScreen extends StatefulWidget {
  const GoogleLoginScreen({super.key});

  @override
  State<GoogleLoginScreen> createState() => _GoogleLoginScreenState();
}

class _GoogleLoginScreenState extends State<GoogleLoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _isRegisterMode = false;
  bool _obscurePassword = true;
  bool _isSigningIn = false;
  String? _errorMessage;

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handlePhonePasswordSubmit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() {
      _isSigningIn = true;
      _errorMessage = null;
    });

    try {
      final authService = context.read<GoogleAuthService>();
      if (_isRegisterMode) {
        await authService.registerWithPhoneAndPassword(
          fullName: _nameController.text,
          phoneNumber: _phoneController.text,
          password: _passwordController.text,
        );
      } else {
        await authService.signInWithPhoneAndPassword(
          phoneNumber: _phoneController.text,
          password: _passwordController.text,
        );
      }
    } on AppFirebaseException catch (e) {
      if (!mounted) return;
      setState(() {
        _isSigningIn = false;
        _errorMessage = e.message;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isSigningIn = false;
        _errorMessage = FirebaseErrorMapper.map(e).message;
      });
    }
  }

  Future<void> _handleGoogleSignIn() async {
    setState(() {
      _isSigningIn = true;
      _errorMessage = null;
    });

    try {
      await context.read<GoogleAuthService>().signInWithGoogle();
    } on AppFirebaseException catch (e) {
      if (!mounted) return;
      setState(() {
        _isSigningIn = false;
        _errorMessage = e.message;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isSigningIn = false;
        _errorMessage = FirebaseErrorMapper.map(e).message;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettingsController>();

    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsetsDirectional.symmetric(
            horizontal: 24,
            vertical: 20,
          ),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Align(
                  alignment: AlignmentDirectional.centerEnd,
                  child: IconButton(
                    tooltip: settings.tr('settingsTitle'),
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) => const SettingsScreen(),
                        ),
                      );
                    },
                    icon: const Icon(
                      Icons.settings_outlined,
                      color: AppTheme.warmGold,
                    ),
                  ),
                ),
                Center(
                  child: Container(
                    width: 82,
                    height: 82,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: AppTheme.cardSurface(context),
                      border: Border.all(color: AppTheme.warmGold, width: 1.5),
                      boxShadow: [
                        BoxShadow(
                          color: AppTheme.warmGold.withValues(alpha: 0.16),
                          blurRadius: 24,
                          spreadRadius: 2,
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.spa_outlined,
                      color: AppTheme.warmGold,
                      size: 38,
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  settings.tr('signInTitle'),
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                        color: AppTheme.warmGold,
                      ),
                ),
                const SizedBox(height: 6),
                Text(
                  settings.tr('signInSubtitle'),
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 20),
                Container(
                  padding: const EdgeInsetsDirectional.all(16),
                  decoration: BoxDecoration(
                    color: AppTheme.cardSurface(context),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      color: AppTheme.warmGold.withValues(alpha: 0.28),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      SegmentedButton<bool>(
                        segments: [
                          ButtonSegment<bool>(
                            value: false,
                            label: Text(settings.tr('loginTab')),
                          ),
                          ButtonSegment<bool>(
                            value: true,
                            label: Text(settings.tr('registerTab')),
                          ),
                        ],
                        selected: <bool>{_isRegisterMode},
                        onSelectionChanged: _isSigningIn
                            ? null
                            : (selection) {
                                setState(() {
                                  _isRegisterMode = selection.first;
                                  _errorMessage = null;
                                });
                              },
                      ),
                      const SizedBox(height: 14),
                      if (_isRegisterMode) ...[
                        TextFormField(
                          controller: _nameController,
                          enabled: !_isSigningIn,
                          decoration: InputDecoration(
                            labelText: settings.tr('fullName'),
                            prefixIcon: const Icon(Icons.person_outline_rounded),
                          ),
                          validator: (val) {
                            if (!_isRegisterMode) return null;
                            if ((val ?? '').trim().length < 2) {
                              return 'يرجى إدخال الاسم الكامل';
                            }
                            return null;
                          },
                        ),
                        const SizedBox(height: 12),
                      ],
                      TextFormField(
                        controller: _phoneController,
                        enabled: !_isSigningIn,
                        keyboardType: TextInputType.phone,
                        textDirection: TextDirection.ltr,
                        decoration: InputDecoration(
                          labelText: settings.tr('phone'),
                          hintText: '0555 12 34 56',
                          prefixIcon: const Icon(Icons.phone_android_rounded),
                        ),
                        validator: (val) {
                          final digits = (val ?? '')
                              .replaceAll(RegExp(r'[^0-9]'), '');
                          if (digits.length < 9) {
                            return 'يرجى إدخال رقم هاتف صحيح';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _passwordController,
                        enabled: !_isSigningIn,
                        obscureText: _obscurePassword,
                        textDirection: TextDirection.ltr,
                        decoration: InputDecoration(
                          labelText: settings.tr('password'),
                          prefixIcon: const Icon(Icons.lock_outline_rounded),
                          suffixIcon: IconButton(
                            onPressed: () => setState(
                              () => _obscurePassword = !_obscurePassword,
                            ),
                            icon: Icon(
                              _obscurePassword
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                            ),
                          ),
                        ),
                        validator: (val) {
                          if ((val ?? '').trim().length < 6) {
                            return 'كلمة السر يجب أن تكون 6 أحرف على الأقل';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed:
                            _isSigningIn ? null : _handlePhonePasswordSubmit,
                        child: _isSigningIn
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2.2,
                                  color: AppTheme.deepCharcoal,
                                ),
                              )
                            : Text(
                                _isRegisterMode
                                    ? settings.tr('phoneSubmitRegister')
                                    : settings.tr('phoneSubmitLogin'),
                              ),
                      ),
                    ],
                  ),
                ),
                if (_errorMessage != null) ...[
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsetsDirectional.all(14),
                    decoration: BoxDecoration(
                      color: AppTheme.errorCrimson.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: AppTheme.errorCrimson.withValues(alpha: 0.45),
                      ),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.error_outline_rounded,
                          color: AppTheme.errorCrimson,
                          size: 20,
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            _errorMessage!,
                            style: const TextStyle(fontSize: 13),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: Divider(
                        color: AppTheme.mutedText(context).withValues(alpha: 0.25),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsetsDirectional.symmetric(
                        horizontal: 12,
                      ),
                      child: Text(
                        settings.tr('orDivider'),
                        style: TextStyle(
                          color: AppTheme.mutedText(context),
                          fontSize: 12,
                        ),
                      ),
                    ),
                    Expanded(
                      child: Divider(
                        color: AppTheme.mutedText(context).withValues(alpha: 0.25),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                ElevatedButton(
                  onPressed: _isSigningIn ? null : _handleGoogleSignIn,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.offWhite,
                    foregroundColor: AppTheme.deepCharcoal,
                    minimumSize: const Size(double.infinity, 54),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: const BorderSide(color: AppTheme.warmGold, width: 1.2),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 26,
                        height: 26,
                        decoration: const BoxDecoration(
                          shape: BoxShape.circle,
                          color: AppTheme.deepCharcoal,
                        ),
                        alignment: Alignment.center,
                        child: const Text(
                          'G',
                          style: TextStyle(
                            color: AppTheme.warmGold,
                            fontWeight: FontWeight.w800,
                            fontSize: 15,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Text(
                        settings.tr('googleSignIn'),
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  'يتم إنشاء بطاقة الولاء تلقائياً للزبائن الجدد برصيد 0 من 5',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        fontSize: 12,
                      ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'settings_screen',
    path: 'lib/screens/shared/settings_screen.dart',
    titleAr: 'شاشة الإعدادات المشتركة لكل الحسابات',
    layer: 'النواة والثيم',
    language: 'dart',
    summaryAr: 'تغيير اللغة (العربية، الفرنسية، الإنجليزية)، وتبديل لون الشاشة (الأسود/الأبيض)، وعرض أو تعديل معلومات التواصل لصاحب المحل.',
    content: `import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/store_contact_model.dart';
import '../../models/user_model.dart';
import '../../services/settings_controller.dart';

class SettingsScreen extends StatelessWidget {
  final UserModel? currentUser;

  const SettingsScreen({
    super.key,
    this.currentUser,
  });

  bool get _canEditContact => currentUser?.isMerchant ?? false;

  void _copyValue(BuildContext context, String value) {
    Clipboard.setData(ClipboardData(text: value));
    final settings = context.read<AppSettingsController>();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(settings.tr('copied'))),
    );
  }

  void _openEditContactSheet(
    BuildContext context,
    StoreContactModel currentContact,
  ) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.cardSurface(context),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => _EditStoreContactSheet(initialContact: currentContact),
    );
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettingsController>();
    final cardColor = AppTheme.cardSurface(context);
    final borderColor = AppTheme.subtleBorder(context);

    return Scaffold(
      appBar: AppBar(
        title: Text(settings.tr('settingsTitle')),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsetsDirectional.fromSTEB(20, 14, 20, 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // 1. قسم اختيار اللغة (العربية، الفرنسية، الإنجليزية)
              Text(
                settings.tr('languageSection'),
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsetsDirectional.all(8),
                decoration: BoxDecoration(
                  color: cardColor,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: borderColor),
                ),
                child: Row(
                  children: AppLanguage.values.map((lang) {
                    final selected = settings.language == lang;
                    return Expanded(
                      child: Padding(
                        padding: const EdgeInsetsDirectional.symmetric(
                          horizontal: 3,
                        ),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(12),
                          onTap: () => settings.setLanguage(lang),
                          child: Container(
                            padding: const EdgeInsetsDirectional.symmetric(
                              vertical: 12,
                            ),
                            decoration: BoxDecoration(
                              color: selected
                                  ? AppTheme.warmGold
                                  : Colors.transparent,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            alignment: Alignment.center,
                            child: Text(
                              lang.displayName,
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                                color: selected
                                    ? AppTheme.deepCharcoal
                                    : Theme.of(context).colorScheme.onSurface,
                              ),
                            ),
                          ),
                        ),
                      ),
                    );
                  }).toList(growable: false),
                ),
              ),

              const SizedBox(height: 22),

              // 2. قسم لون شاشة العرض (الأسود / الأبيض)
              Text(
                settings.tr('themeSection'),
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: _ThemeOptionCard(
                      label: settings.tr('themeDark'),
                      swatchColor: AppTheme.deepCharcoal,
                      selected: settings.isDarkTheme,
                      onTap: () => settings.setThemeMode(ThemeMode.dark),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _ThemeOptionCard(
                      label: settings.tr('themeLight'),
                      swatchColor: AppTheme.pureWhite,
                      selected: !settings.isDarkTheme,
                      onTap: () => settings.setThemeMode(ThemeMode.light),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 24),

              // 3. خانة معلومات التواصل الخاصة بصاحب المحل
              StreamBuilder<StoreContactModel>(
                stream: currentUser != null
                    ? settings.watchStoreContact()
                    : Stream<StoreContactModel>.value(
                        StoreContactModel.defaults(),
                      ),
                initialData: StoreContactModel.defaults(),
                builder: (context, snapshot) {
                  final contact =
                      snapshot.data ?? StoreContactModel.defaults();
                  return Container(
                    padding: const EdgeInsetsDirectional.all(16),
                    decoration: BoxDecoration(
                      color: cardColor,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: AppTheme.warmGold.withValues(alpha: 0.45),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.storefront_rounded,
                              color: AppTheme.warmGold,
                              size: 22,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                settings.tr('merchantContactSection'),
                                style: Theme.of(context)
                                    .textTheme
                                    .titleMedium
                                    ?.copyWith(color: AppTheme.warmGold),
                              ),
                            ),
                            if (_canEditContact)
                              TextButton.icon(
                                onPressed: () =>
                                    _openEditContactSheet(context, contact),
                                icon: const Icon(
                                  Icons.edit_outlined,
                                  size: 16,
                                  color: AppTheme.warmGold,
                                ),
                                label: Text(
                                  settings.tr('editContact'),
                                  style: const TextStyle(
                                    color: AppTheme.warmGold,
                                    fontSize: 12,
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        _ContactRow(
                          icon: Icons.badge_outlined,
                          label: settings.tr('shopName'),
                          value: contact.shopName,
                        ),
                        _ContactRow(
                          icon: Icons.person_outline_rounded,
                          label: settings.tr('ownerName'),
                          value: contact.ownerName,
                        ),
                        _ContactRow(
                          icon: Icons.phone_outlined,
                          label: settings.tr('phone'),
                          value: contact.phone,
                          isLtr: true,
                          onCopy: () => _copyValue(context, contact.phone),
                        ),
                        _ContactRow(
                          icon: Icons.chat_outlined,
                          label: settings.tr('whatsapp'),
                          value: contact.whatsapp,
                          isLtr: true,
                          onCopy: () => _copyValue(context, contact.whatsapp),
                        ),
                        _ContactRow(
                          icon: Icons.email_outlined,
                          label: settings.tr('email'),
                          value: contact.email,
                          isLtr: true,
                          onCopy: () => _copyValue(context, contact.email),
                        ),
                        _ContactRow(
                          icon: Icons.location_on_outlined,
                          label: settings.tr('address'),
                          value: contact.address,
                        ),
                        _ContactRow(
                          icon: Icons.schedule_rounded,
                          label: settings.tr('workingHours'),
                          value: contact.workingHours,
                          isLtr: true,
                          showDivider: false,
                        ),
                      ],
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ThemeOptionCard extends StatelessWidget {
  final String label;
  final Color swatchColor;
  final bool selected;
  final VoidCallback onTap;

  const _ThemeOptionCard({
    required this.label,
    required this.swatchColor,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsetsDirectional.all(14),
        decoration: BoxDecoration(
          color: AppTheme.cardSurface(context),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected
                ? AppTheme.warmGold
                : AppTheme.subtleBorder(context),
            width: selected ? 1.6 : 1,
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: swatchColor,
                shape: BoxShape.circle,
                border: Border.all(color: AppTheme.warmGold, width: 1.4),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w700,
                  color: selected
                      ? AppTheme.warmGold
                      : Theme.of(context).colorScheme.onSurface,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ContactRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final bool isLtr;
  final bool showDivider;
  final VoidCallback? onCopy;

  const _ContactRow({
    required this.icon,
    required this.label,
    required this.value,
    this.isLtr = false,
    this.showDivider = true,
    this.onCopy,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsetsDirectional.symmetric(vertical: 8),
          child: Row(
            children: [
              Icon(icon, size: 18, color: AppTheme.warmGold),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: Theme.of(context)
                          .textTheme
                          .bodyMedium
                          ?.copyWith(fontSize: 11.5),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      value,
                      textDirection:
                          isLtr ? TextDirection.ltr : null,
                      style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w600,
                          ),
                    ),
                  ],
                ),
              ),
              if (onCopy != null)
                IconButton(
                  onPressed: onCopy,
                  icon: Icon(
                    Icons.copy_rounded,
                    size: 17,
                    color: AppTheme.mutedText(context),
                  ),
                ),
            ],
          ),
        ),
        if (showDivider)
          Divider(
            height: 1,
            color: AppTheme.subtleBorder(context),
          ),
      ],
    );
  }
}

class _EditStoreContactSheet extends StatefulWidget {
  final StoreContactModel initialContact;

  const _EditStoreContactSheet({required this.initialContact});

  @override
  State<_EditStoreContactSheet> createState() => _EditStoreContactSheetState();
}

class _EditStoreContactSheetState extends State<_EditStoreContactSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _shopNameCtrl;
  late final TextEditingController _ownerNameCtrl;
  late final TextEditingController _phoneCtrl;
  late final TextEditingController _whatsappCtrl;
  late final TextEditingController _emailCtrl;
  late final TextEditingController _addressCtrl;
  late final TextEditingController _hoursCtrl;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _shopNameCtrl = TextEditingController(text: widget.initialContact.shopName);
    _ownerNameCtrl = TextEditingController(text: widget.initialContact.ownerName);
    _phoneCtrl = TextEditingController(text: widget.initialContact.phone);
    _whatsappCtrl = TextEditingController(text: widget.initialContact.whatsapp);
    _emailCtrl = TextEditingController(text: widget.initialContact.email);
    _addressCtrl = TextEditingController(text: widget.initialContact.address);
    _hoursCtrl = TextEditingController(text: widget.initialContact.workingHours);
  }

  @override
  void dispose() {
    _shopNameCtrl.dispose();
    _ownerNameCtrl.dispose();
    _phoneCtrl.dispose();
    _whatsappCtrl.dispose();
    _emailCtrl.dispose();
    _addressCtrl.dispose();
    _hoursCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() => _saving = true);
    try {
      final settings = context.read<AppSettingsController>();
      await settings.updateStoreContact(
        StoreContactModel(
          shopName: _shopNameCtrl.text,
          ownerName: _ownerNameCtrl.text,
          phone: _phoneCtrl.text,
          whatsapp: _whatsappCtrl.text,
          email: _emailCtrl.text,
          address: _addressCtrl.text,
          workingHours: _hoursCtrl.text,
        ),
      );
      if (!mounted) return;
      Navigator.of(context).pop();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(settings.tr('contactUpdated'))),
      );
    } on AppFirebaseException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message)),
      );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettingsController>();
    return Padding(
      padding: EdgeInsetsDirectional.only(
        start: 20,
        end: 20,
        top: 18,
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                settings.tr('editContact'),
                style: Theme.of(context)
                    .textTheme
                    .titleLarge
                    ?.copyWith(color: AppTheme.warmGold),
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _shopNameCtrl,
                decoration: InputDecoration(labelText: settings.tr('shopName')),
                validator: (v) =>
                    (v ?? '').trim().length < 2 ? 'مطلوب' : null,
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _ownerNameCtrl,
                decoration: InputDecoration(labelText: settings.tr('ownerName')),
                validator: (v) =>
                    (v ?? '').trim().length < 2 ? 'مطلوب' : null,
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _phoneCtrl,
                textDirection: TextDirection.ltr,
                decoration: InputDecoration(labelText: settings.tr('phone')),
                validator: (v) =>
                    (v ?? '').trim().length < 6 ? 'مطلوب' : null,
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _whatsappCtrl,
                textDirection: TextDirection.ltr,
                decoration: InputDecoration(labelText: settings.tr('whatsapp')),
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _emailCtrl,
                textDirection: TextDirection.ltr,
                decoration: InputDecoration(labelText: settings.tr('email')),
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _addressCtrl,
                decoration: InputDecoration(labelText: settings.tr('address')),
              ),
              const SizedBox(height: 10),
              TextFormField(
                controller: _hoursCtrl,
                textDirection: TextDirection.ltr,
                decoration: InputDecoration(labelText: settings.tr('workingHours')),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: _saving ? null : _save,
                child: Text(settings.tr('saveContact')),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`,
  },
];
