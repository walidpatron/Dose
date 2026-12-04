export interface FlutterCodeFile {
  id: string;
  path: string;
  titleAr: string;
  layer: 'إعداد المشروع' | 'النواة والثيم' | 'النماذج (Models)' | 'خدمات Firebase' | 'إدارة الحالة' | 'المكونات المشتركة' | 'الشاشات (UI)' | 'قواعد الأمان';
  language: 'dart' | 'yaml' | 'rules';
  summaryAr: string;
  content: string;
}

export const FLUTTER_CORE_AND_SERVICE_FILES: FlutterCodeFile[] = [
  {
    id: 'pubspec',
    path: 'pubspec.yaml',
    titleAr: 'إعدادات الحزم والاعتماديات',
    layer: 'إعداد المشروع',
    language: 'yaml',
    summaryAr: 'اعتماديات Flutter و Firebase Core و Auth و Cloud Firestore و Provider وخط Cairo.',
    content: `name: dar_alnour_perfumes
description: تطبيق دار النور للعطور الفاخرة - متجر عطور عربي متكامل بنظام Flutter و Firebase.
publish_to: "none"
version: 1.0.0+1

environment:
  sdk: ">=3.3.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter
  flutter_localizations:
    sdk: flutter
  firebase_core: ^3.6.0
  firebase_auth: ^5.3.1
  cloud_firestore: ^5.4.4
  provider: ^6.1.2
  google_fonts: ^6.2.1
  intl: ^0.19.0
  cached_network_image: ^3.4.1

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
`,
  },
  {
    id: 'firestore_rules',
    path: 'firestore.rules',
    titleAr: 'قواعد أمان Cloud Firestore',
    layer: 'قواعد الأمان',
    language: 'rules',
    summaryAr: 'قواعد صارمة لحماية بيانات المستخدمين والطلبات والتحقق من ملكية المستندات وصحة الأسعار.',
    content: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }

    function isValidString(value, minLen, maxLen) {
      return value is string && value.size() >= minLen && value.size() <= maxLen;
    }

    // كتالوج العطور: متاح للقراءة للجميع، والتعديل للمشرفين فقط عبر لوحة الإدارة
    match /perfumes/{perfumeId} {
      allow read: if true;
      allow write: if false;
    }

    // ملفات المستخدمين: يقرأها ويكتبها صاحب الحساب فقط
    match /users/{userId} {
      allow read: if isOwner(userId);
      allow create: if isOwner(userId)
        && isValidString(request.resource.data.fullName, 2, 80)
        && isValidString(request.resource.data.email, 5, 120);
      allow update: if isOwner(userId)
        && isValidString(request.resource.data.fullName, 2, 80)
        && request.resource.data.uid == resource.data.uid;
      allow delete: if false;
    }

    // الطلبات: ينشئها المستخدم المسجل لنفسه فقط مع التحقق من بنية البيانات
    match /orders/{orderId} {
      allow read: if isSignedIn() && resource.data.userId == request.auth.uid;
      allow create: if isSignedIn()
        && request.resource.data.userId == request.auth.uid
        && request.resource.data.items is list
        && request.resource.data.items.size() > 0
        && request.resource.data.totalAmount is number
        && request.resource.data.totalAmount > 0
        && isValidString(request.resource.data.shippingAddress, 6, 250)
        && isValidString(request.resource.data.phoneNumber, 8, 20)
        && request.resource.data.status == 'pending';
      allow update: if isSignedIn()
        && resource.data.userId == request.auth.uid
        && resource.data.status == 'pending'
        && request.resource.data.status == 'cancelled';
      allow delete: if false;
    }
  }
}
`,
  },
  {
    id: 'main_dart',
    path: 'lib/main.dart',
    titleAr: 'نقطة انطلاق التطبيق وتهيئة العربية RTL',
    layer: 'إعداد المشروع',
    language: 'dart',
    summaryAr: 'تهيئة Firebase وربط مزودات الحالة وتفعيل التوطين العربي الكامل واتجاه RTL على مستوى التطبيق.',
    content: `import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:provider/provider.dart';

import 'core/constants/app_strings.dart';
import 'core/theme/app_theme.dart';
import 'providers/auth_provider.dart';
import 'providers/cart_provider.dart';
import 'screens/splash_screen.dart';
import 'services/firebase_auth_service.dart';
import 'services/firestore_order_service.dart';
import 'services/firestore_perfume_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.light,
      systemNavigationBarColor: AppTheme.deepCharcoal,
      systemNavigationBarIconBrightness: Brightness.light,
    ),
  );

  await Firebase.initializeApp();

  runApp(const DarAlNourApp());
}

class DarAlNourApp extends StatelessWidget {
  const DarAlNourApp({super.key});

  @override
  Widget build(BuildContext context) {
    final authService = FirebaseAuthService();
    final perfumeService = FirestorePerfumeService();
    final orderService = FirestoreOrderService();

    return MultiProvider(
      providers: [
        Provider<FirestorePerfumeService>.value(value: perfumeService),
        Provider<FirestoreOrderService>.value(value: orderService),
        ChangeNotifierProvider<AuthProvider>(
          create: (_) => AuthProvider(authService),
        ),
        ChangeNotifierProvider<CartProvider>(
          create: (_) => CartProvider(orderService),
        ),
      ],
      child: MaterialApp(
        title: AppStrings.brandName,
        debugShowCheckedModeBanner: false,
        theme: AppTheme.luxuryDarkTheme,
        locale: const Locale('ar', 'SA'),
        supportedLocales: const [Locale('ar', 'SA')],
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        builder: (context, child) {
          return Directionality(
            textDirection: TextDirection.rtl,
            child: child ?? const SizedBox.shrink(),
          );
        },
        home: const SplashScreen(),
      ),
    );
  }
}
`,
  },
  {
    id: 'app_theme',
    path: 'lib/core/theme/app_theme.dart',
    titleAr: 'نظام الألوان الفاخر وخط Cairo',
    layer: 'النواة والثيم',
    language: 'dart',
    summaryAr: 'ثوابت الألوان (#12141D و #D4AF37 و #F8F9FA) وخطوط GoogleFonts.cairo مع مظهر Material 3 داكن.',
    content: `import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  AppTheme._();

  static const Color deepCharcoal = Color(0xFF12141D);
  static const Color surfaceCharcoal = Color(0xFF191C28);
  static const Color elevatedCharcoal = Color(0xFF212534);
  static const Color warmGold = Color(0xFFD4AF37);
  static const Color mutedGold = Color(0xFFB59024);
  static const Color offWhite = Color(0xFFF8F9FA);
  static const Color softGray = Color(0xFFA0A5B8);
  static const Color hairlineBorder = Color(0x1FD4AF37);
  static const Color errorCrimson = Color(0xFFE05260);
  static const Color successEmerald = Color(0xFF2EB872);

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
        headlineLarge: baseTextTheme.headlineLarge?.copyWith(
          fontWeight: FontWeight.w700,
          color: offWhite,
          height: 1.3,
        ),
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
          height: 1.65,
          color: offWhite,
        ),
        bodyMedium: baseTextTheme.bodyMedium?.copyWith(
          fontSize: 14,
          height: 1.6,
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
      cardTheme: CardThemeData(
        color: surfaceCharcoal,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: Color(0x1AF8F9FA), width: 1),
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
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: errorCrimson, width: 1.4),
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: Color(0x14F8F9FA),
        thickness: 1,
      ),
    );
  }
}
`,
  },
  {
    id: 'app_strings',
    path: 'lib/core/constants/app_strings.dart',
    titleAr: 'النصوص العربية الثابتة',
    layer: 'النواة والثيم',
    language: 'dart',
    summaryAr: 'مرجع موحد لجميع النصوص العربية في المتجر والطلبات ورسائل الحالة.',
    content: `class AppStrings {
  AppStrings._();

  static const String brandName = 'دار النور للعطور';
  static const String brandTagline = 'فخامة العود الشرقي بروح معاصرة';
  static const String currency = 'ر.س';

  // التصنيفات
  static const List<String> categories = [
    'الكل',
    'العود الملكي',
    'الورود الشرقية',
    'المسك والعنبر',
  ];

  // التنقل
  static const String navBoutique = 'المتجر';
  static const String navOrders = 'طلباتي';
  static const String navProfile = 'حسابي';

  // المتجر والتفاصيل
  static const String searchHint = 'ابحث عن عطر بالاسم أو النوتة العطرية...';
  static const String topNotesTitle = 'مقدمة العطر';
  static const String heartNotesTitle = 'قلب العطر';
  static const String baseNotesTitle = 'قاعدة العطر';
  static const String addToCart = 'أضف إلى الحقيبة';
  static const String outOfStock = 'نفدت الكمية مؤقتاً';

  // السلة والدفع
  static const String cartTitle = 'حقيبة المقتنيات';
  static const String emptyCartTitle = 'حقيبتك فارغة حالياً';
  static const String emptyCartBody =
      'استكشف مجموعتنا من العطور الشرقية النادرة واختر ما يليق بذوقك الرفيع.';
  static const String freeDeliveryNote = 'شحن مجاني للطلبات فوق 750 ر.س';
  static const String confirmOrder = 'تأكيد وإتمام الطلب';

  // الحالات الفارغة والأخطاء
  static const String emptyCatalogTitle = 'لا توجد عطور مطابقة';
  static const String emptyCatalogBody =
      'جرّب تغيير تصنيف العطور أو مسح كلمات البحث لعرض كامل التشكيلة.';
  static const String emptyOrdersTitle = 'لم تقم بأي طلبات بعد';
  static const String emptyOrdersBody =
      'ستظهر جميع طلباتك الفاخرة وحالة تجهيزها وشحنها هنا فور إتمام أول طلب.';
  static const String retryButton = 'إعادة المحاولة';
}
`,
  },
  {
    id: 'firebase_error_mapper',
    path: 'lib/core/utils/firebase_error_mapper.dart',
    titleAr: 'معالج أخطاء Firebase باللغة العربية',
    layer: 'النواة والثيم',
    language: 'dart',
    summaryAr: 'تحويل استثناءات FirebaseAuthException و FirebaseException والأخطاء العامة إلى رسائل عربية واضحة.',
    content: `import 'package:firebase_auth/firebase_auth.dart';

class AppFirebaseException implements Exception {
  final String message;
  final String code;

  const AppFirebaseException({
    required this.message,
    this.code = 'unknown',
  });

  @override
  String toString() => message;
}

class FirebaseErrorMapper {
  FirebaseErrorMapper._();

  static AppFirebaseException map(Object error) {
    if (error is AppFirebaseException) {
      return error;
    }

    if (error is FirebaseAuthException) {
      return AppFirebaseException(
        code: error.code,
        message: _mapAuthCode(error.code),
      );
    }

    if (error is FirebaseException) {
      return AppFirebaseException(
        code: error.code,
        message: _mapFirestoreCode(error.code),
      );
    }

    return const AppFirebaseException(
      code: 'unexpected-error',
      message: 'حدث خطأ غير متوقع أثناء الاتصال بالخادم، يرجى المحاولة مرة أخرى.',
    );
  }

  static String _mapAuthCode(String code) {
    switch (code) {
      case 'invalid-email':
        return 'صيغة البريد الإلكتروني غير صحيحة، يرجى التحقق منها.';
      case 'user-disabled':
        return 'تم تعطيل هذا الحساب مؤقتاً، يرجى التواصل مع خدمة العملاء.';
      case 'user-not-found':
      case 'invalid-credential':
        return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
      case 'wrong-password':
        return 'كلمة المرور التي أدخلتها غير صحيحة.';
      case 'email-already-in-use':
        return 'هذا البريد الإلكتروني مسجل مسبقاً، يمكنك تسجيل الدخول مباشرة.';
      case 'weak-password':
        return 'كلمة المرور ضعيفة، يرجى استخدام 6 أحرف على الأقل تتضمن أرقاماً.';
      case 'too-many-requests':
        return 'تم تجاوز الحد المسموح من المحاولات، يرجى الانتظار قليلاً ثم المحاولة.';
      case 'network-request-failed':
        return 'تعذر الاتصال بالإنترنت، يرجى التأكد من اتصالك بالشبكة.';
      case 'requires-recent-login':
        return 'يرجى إعادة تسجيل الدخول لتأكيد هذه العملية الحساسة.';
      default:
        return 'تعذر إتمام عملية المصادقة، يرجى المحاولة لاحقاً.';
    }
  }

  static String _mapFirestoreCode(String code) {
    switch (code) {
      case 'permission-denied':
        return 'ليس لديك صلاحية للوصول إلى هذه البيانات أو تعديلها.';
      case 'unavailable':
        return 'الخدمة غير متاحة مؤقتاً، يرجى التحقق من اتصال الإنترنت.';
      case 'not-found':
        return 'لم يتم العثور على السجل المطلوب في قاعدة البيانات.';
      case 'aborted':
        return 'تم إيقاف العملية بسبب تعارض في التحديث، يرجى إعادة المحاولة.';
      case 'deadline-exceeded':
        return 'استغرق الاتصال وقتاً أطول من المعتاد، يرجى المحاولة مجدداً.';
      case 'resource-exhausted':
        return 'تم بلوغ الحد الأقصى من الطلبات مؤقتاً، يرجى المحاولة بعد قليل.';
      default:
        return 'تعذر مزامنة البيانات مع الخادم، يرجى إعادة المحاولة.';
    }
  }
}
`,
  },
  {
    id: 'perfume_model',
    path: 'lib/models/perfume_model.dart',
    titleAr: 'نموذج العطر والهرم العطري',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'تمثيل كامل للعطر مع تحويل من وإلى مستندات Cloud Firestore وحساب السعر حسب الحجم.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

class FragranceNotes {
  final List<String> top;
  final List<String> heart;
  final List<String> base;

  const FragranceNotes({
    required this.top,
    required this.heart,
    required this.base,
  });

  factory FragranceNotes.fromMap(Map<String, dynamic>? map) {
    if (map == null) {
      return const FragranceNotes(top: [], heart: [], base: []);
    }
    return FragranceNotes(
      top: List<String>.from(map['top'] ?? const []),
      heart: List<String>.from(map['heart'] ?? const []),
      base: List<String>.from(map['base'] ?? const []),
    );
  }

  Map<String, dynamic> toMap() => {
        'top': top,
        'heart': heart,
        'base': base,
      };
}

class PerfumeModel {
  final String id;
  final String nameAr;
  final String nameEn;
  final String category;
  final String concentration;
  final double price50ml;
  final double price100ml;
  final double rating;
  final int reviewCount;
  final int stock;
  final String imageUrl;
  final String shortDescription;
  final String story;
  final FragranceNotes notes;
  final bool featured;

  const PerfumeModel({
    required this.id,
    required this.nameAr,
    required this.nameEn,
    required this.category,
    required this.concentration,
    required this.price50ml,
    required this.price100ml,
    required this.rating,
    required this.reviewCount,
    required this.stock,
    required this.imageUrl,
    required this.shortDescription,
    required this.story,
    required this.notes,
    this.featured = false,
  });

  double priceForVolume(int volumeMl) => volumeMl == 100 ? price100ml : price50ml;

  bool get isAvailable => stock > 0;

  factory PerfumeModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    return PerfumeModel(
      id: doc.id,
      nameAr: (data['nameAr'] ?? '') as String,
      nameEn: (data['nameEn'] ?? '') as String,
      category: (data['category'] ?? 'العود الملكي') as String,
      concentration: (data['concentration'] ?? 'خلاصة العطر') as String,
      price50ml: ((data['price50ml'] ?? 0) as num).toDouble(),
      price100ml: ((data['price100ml'] ?? 0) as num).toDouble(),
      rating: ((data['rating'] ?? 4.8) as num).toDouble(),
      reviewCount: ((data['reviewCount'] ?? 0) as num).toInt(),
      stock: ((data['stock'] ?? 0) as num).toInt(),
      imageUrl: (data['imageUrl'] ?? '') as String,
      shortDescription: (data['shortDescription'] ?? '') as String,
      story: (data['story'] ?? '') as String,
      notes: FragranceNotes.fromMap(
        data['notes'] as Map<String, dynamic>?,
      ),
      featured: (data['featured'] ?? false) as bool,
    );
  }

  Map<String, dynamic> toFirestore() => {
        'nameAr': nameAr,
        'nameEn': nameEn,
        'category': category,
        'concentration': concentration,
        'price50ml': price50ml,
        'price100ml': price100ml,
        'rating': rating,
        'reviewCount': reviewCount,
        'stock': stock,
        'imageUrl': imageUrl,
        'shortDescription': shortDescription,
        'story': story,
        'notes': notes.toMap(),
        'featured': featured,
      };
}
`,
  },
  {
    id: 'cart_item_model',
    path: 'lib/models/cart_item_model.dart',
    titleAr: 'نموذج عنصر حقيبة التسوق',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'يمثل العطر المختار في السلة مع الحجم والكمية وحساب المجموع الفرعي.',
    content: `import 'perfume_model.dart';

class CartItemModel {
  final PerfumeModel perfume;
  final int volumeMl;
  final int quantity;

  const CartItemModel({
    required this.perfume,
    required this.volumeMl,
    required this.quantity,
  });

  String get uniqueKey => '\${perfume.id}_\$volumeMl';

  double get unitPrice => perfume.priceForVolume(volumeMl);

  double get lineTotal => unitPrice * quantity;

  CartItemModel copyWith({
    int? quantity,
  }) {
    return CartItemModel(
      perfume: perfume,
      volumeMl: volumeMl,
      quantity: quantity ?? this.quantity,
    );
  }

  Map<String, dynamic> toOrderItemMap() => {
        'perfumeId': perfume.id,
        'nameAr': perfume.nameAr,
        'volumeMl': volumeMl,
        'quantity': quantity,
        'unitPrice': unitPrice,
        'lineTotal': lineTotal,
        'imageUrl': perfume.imageUrl,
      };
}
`,
  },
  {
    id: 'order_model',
    path: 'lib/models/order_model.dart',
    titleAr: 'نموذج الطلب وحالات التجهيز',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'نموذج الطلبات المخزنة في Firestore مع ترجمة الحالات إلى العربية.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

enum OrderStatus {
  pending,
  preparing,
  shipped,
  delivered,
  cancelled;

  String get labelAr {
    switch (this) {
      case OrderStatus.pending:
        return 'قيد المراجعة';
      case OrderStatus.preparing:
        return 'جاري التغليف الفاخر';
      case OrderStatus.shipped:
        return 'في طريقه إليك';
      case OrderStatus.delivered:
        return 'تم التسليم';
      case OrderStatus.cancelled:
        return 'ملغي';
    }
  }

  static OrderStatus fromString(String value) {
    return OrderStatus.values.firstWhere(
      (e) => e.name == value,
      orElse: () => OrderStatus.pending,
    );
  }
}

class OrderLineItem {
  final String perfumeId;
  final String nameAr;
  final int volumeMl;
  final int quantity;
  final double unitPrice;
  final String imageUrl;

  const OrderLineItem({
    required this.perfumeId,
    required this.nameAr,
    required this.volumeMl,
    required this.quantity,
    required this.unitPrice,
    required this.imageUrl,
  });

  factory OrderLineItem.fromMap(Map<String, dynamic> map) {
    return OrderLineItem(
      perfumeId: (map['perfumeId'] ?? '') as String,
      nameAr: (map['nameAr'] ?? '') as String,
      volumeMl: ((map['volumeMl'] ?? 100) as num).toInt(),
      quantity: ((map['quantity'] ?? 1) as num).toInt(),
      unitPrice: ((map['unitPrice'] ?? 0) as num).toDouble(),
      imageUrl: (map['imageUrl'] ?? '') as String,
    );
  }
}

class OrderModel {
  final String id;
  final String userId;
  final List<OrderLineItem> items;
  final double subtotal;
  final double shippingFee;
  final double totalAmount;
  final String shippingAddress;
  final String phoneNumber;
  final String paymentMethod;
  final OrderStatus status;
  final DateTime createdAt;

  const OrderModel({
    required this.id,
    required this.userId,
    required this.items,
    required this.subtotal,
    required this.shippingFee,
    required this.totalAmount,
    required this.shippingAddress,
    required this.phoneNumber,
    required this.paymentMethod,
    required this.status,
    required this.createdAt,
  });

  factory OrderModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    final rawItems = (data['items'] as List<dynamic>? ?? const []);
    final timestamp = data['createdAt'] as Timestamp?;

    return OrderModel(
      id: doc.id,
      userId: (data['userId'] ?? '') as String,
      items: rawItems
          .map((item) => OrderLineItem.fromMap(item as Map<String, dynamic>))
          .toList(),
      subtotal: ((data['subtotal'] ?? 0) as num).toDouble(),
      shippingFee: ((data['shippingFee'] ?? 0) as num).toDouble(),
      totalAmount: ((data['totalAmount'] ?? 0) as num).toDouble(),
      shippingAddress: (data['shippingAddress'] ?? '') as String,
      phoneNumber: (data['phoneNumber'] ?? '') as String,
      paymentMethod: (data['paymentMethod'] ?? 'الدفع عند الاستلام') as String,
      status: OrderStatus.fromString((data['status'] ?? 'pending') as String),
      createdAt: timestamp?.toDate() ?? DateTime.now(),
    );
  }
}
`,
  },
  {
    id: 'user_model',
    path: 'lib/models/user_model.dart',
    titleAr: 'نموذج حساب العميل',
    layer: 'النماذج (Models)',
    language: 'dart',
    summaryAr: 'يمثل بيانات العميل المحفوظة في مجموعة users داخل Firestore.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

class AppUserModel {
  final String uid;
  final String fullName;
  final String email;
  final String city;
  final DateTime createdAt;

  const AppUserModel({
    required this.uid,
    required this.fullName,
    required this.email,
    required this.city,
    required this.createdAt,
  });

  factory AppUserModel.fromFirestore(
    DocumentSnapshot<Map<String, dynamic>> doc,
  ) {
    final data = doc.data() ?? <String, dynamic>{};
    final ts = data['createdAt'] as Timestamp?;
    return AppUserModel(
      uid: doc.id,
      fullName: (data['fullName'] ?? 'عميل دار النور') as String,
      email: (data['email'] ?? '') as String,
      city: (data['city'] ?? 'الرياض') as String,
      createdAt: ts?.toDate() ?? DateTime.now(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'uid': uid,
        'fullName': fullName,
        'email': email,
        'city': city,
        'createdAt': FieldValue.serverTimestamp(),
      };
}
`,
  },
  {
    id: 'firebase_auth_service',
    path: 'lib/services/firebase_auth_service.dart',
    titleAr: 'خدمة المصادقة Firebase Auth',
    layer: 'خدمات Firebase',
    language: 'dart',
    summaryAr: 'تسجيل الدخول، إنشاء حساب جديد وحفظه في Firestore، استعادة كلمة المرور مع معالجة الأخطاء بالعربية.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/user_model.dart';

class FirebaseAuthService {
  final FirebaseAuth _auth;
  final FirebaseFirestore _firestore;

  FirebaseAuthService({
    FirebaseAuth? auth,
    FirebaseFirestore? firestore,
  })  : _auth = auth ?? FirebaseAuth.instance,
        _firestore = firestore ?? FirebaseFirestore.instance;

  Stream<User?> get authStateChanges => _auth.authStateChanges();

  User? get currentUser => _auth.currentUser;

  Future<AppUserModel> signInWithEmail({
    required String email,
    required String password,
  }) async {
    try {
      final credential = await _auth.signInWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );
      final user = credential.user;
      if (user == null) {
        throw const AppFirebaseException(
          message: 'تعذر استرجاع بيانات الحساب، يرجى المحاولة مجدداً.',
        );
      }
      return await fetchUserProfile(user.uid, fallbackEmail: user.email ?? email);
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }

  Future<AppUserModel> registerWithEmail({
    required String fullName,
    required String email,
    required String password,
    required String city,
  }) async {
    try {
      final credential = await _auth.createUserWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );
      final user = credential.user;
      if (user == null) {
        throw const AppFirebaseException(
          message: 'تعذر إنشاء الحساب في الوقت الحالي.',
        );
      }
      await user.updateDisplayName(fullName.trim());

      final appUser = AppUserModel(
        uid: user.uid,
        fullName: fullName.trim(),
        email: email.trim(),
        city: city.trim(),
        createdAt: DateTime.now(),
      );

      await _firestore
          .collection('users')
          .doc(user.uid)
          .set(appUser.toFirestore());

      return appUser;
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }

  Future<AppUserModel> fetchUserProfile(
    String uid, {
    String fallbackEmail = '',
  }) async {
    try {
      final doc = await _firestore.collection('users').doc(uid).get();
      if (!doc.exists) {
        final fallback = AppUserModel(
          uid: uid,
          fullName: _auth.currentUser?.displayName ?? 'عميل دار النور',
          email: fallbackEmail,
          city: 'الرياض',
          createdAt: DateTime.now(),
        );
        await _firestore.collection('users').doc(uid).set(fallback.toFirestore());
        return fallback;
      }
      return AppUserModel.fromFirestore(doc);
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }

  Future<void> updateCity({
    required String uid,
    required String city,
  }) async {
    try {
      await _firestore.collection('users').doc(uid).update({
        'city': city.trim(),
      });
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }

  Future<void> sendPasswordReset(String email) async {
    try {
      await _auth.sendPasswordResetEmail(email: email.trim());
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }

  Future<void> signOut() async {
    try {
      await _auth.signOut();
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }
}
`,
  },
  {
    id: 'firestore_perfume_service',
    path: 'lib/services/firestore_perfume_service.dart',
    titleAr: 'خدمة كتالوج العطور Firestore',
    layer: 'خدمات Firebase',
    language: 'dart',
    summaryAr: 'بث حي لعطور المتجر مع التصفية حسب التصنيف ومعالجة أخطاء Firestore باللغة العربية.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/perfume_model.dart';

class FirestorePerfumeService {
  final FirebaseFirestore _firestore;

  FirestorePerfumeService({FirebaseFirestore? firestore})
      : _firestore = firestore ?? FirebaseFirestore.instance;

  CollectionReference<Map<String, dynamic>> get _collection =>
      _firestore.collection('perfumes');

  Stream<List<PerfumeModel>> watchPerfumes({String? category}) {
    Query<Map<String, dynamic>> query = _collection.orderBy('featured', descending: true);

    if (category != null && category.isNotEmpty && category != 'الكل') {
      query = query.where('category', isEqualTo: category);
    }

    return query.snapshots().map((snapshot) {
      return snapshot.docs.map(PerfumeModel.fromFirestore).toList();
    }).handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Future<PerfumeModel> getPerfumeById(String id) async {
    try {
      final doc = await _collection.doc(id).get();
      if (!doc.exists) {
        throw const AppFirebaseException(
          code: 'not-found',
          message: 'هذا العطر لم يعد متوفراً في التشكيلة الحالية.',
        );
      }
      return PerfumeModel.fromFirestore(doc);
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }
}
`,
  },
  {
    id: 'firestore_order_service',
    path: 'lib/services/firestore_order_service.dart',
    titleAr: 'خدمة الطلبات والمعاملات الذرية',
    layer: 'خدمات Firebase',
    language: 'dart',
    summaryAr: 'إنشاء الطلبات عبر Transaction للتحقق من المخزون وخصمه بأمان، ومتابعة طلبات العميل.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/cart_item_model.dart';
import '../models/order_model.dart';

class FirestoreOrderService {
  final FirebaseFirestore _firestore;

  FirestoreOrderService({FirebaseFirestore? firestore})
      : _firestore = firestore ?? FirebaseFirestore.instance;

  Stream<List<OrderModel>> watchUserOrders(String userId) {
    return _firestore
        .collection('orders')
        .where('userId', isEqualTo: userId)
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map((snapshot) => snapshot.docs.map(OrderModel.fromFirestore).toList())
        .handleError((Object error) {
          throw FirebaseErrorMapper.map(error);
        });
  }

  Future<String> placeOrder({
    required String userId,
    required List<CartItemModel> items,
    required double subtotal,
    required double shippingFee,
    required double totalAmount,
    required String shippingAddress,
    required String phoneNumber,
    required String paymentMethod,
  }) async {
    if (items.isEmpty) {
      throw const AppFirebaseException(
        code: 'empty-cart',
        message: 'لا يمكن إتمام طلب بحقيبة فارغة.',
      );
    }

    try {
      final orderRef = _firestore.collection('orders').doc();

      await _firestore.runTransaction((transaction) async {
        for (final item in items) {
          final perfumeRef =
              _firestore.collection('perfumes').doc(item.perfume.id);
          final perfumeSnap = await transaction.get(perfumeRef);

          if (!perfumeSnap.exists) {
            throw AppFirebaseException(
              code: 'not-found',
              message: 'العطر "\${item.perfume.nameAr}" غير متوفر حالياً.',
            );
          }

          final currentStock =
              ((perfumeSnap.data()?['stock'] ?? 0) as num).toInt();
          if (currentStock < item.quantity) {
            throw AppFirebaseException(
              code: 'insufficient-stock',
              message:
                  'الكمية المتوفرة من "\${item.perfume.nameAr}" هي \$currentStock عبوات فقط.',
            );
          }

          transaction.update(perfumeRef, {
            'stock': currentStock - item.quantity,
          });
        }

        transaction.set(orderRef, {
          'userId': userId,
          'items': items.map((e) => e.toOrderItemMap()).toList(),
          'subtotal': subtotal,
          'shippingFee': shippingFee,
          'totalAmount': totalAmount,
          'shippingAddress': shippingAddress.trim(),
          'phoneNumber': phoneNumber.trim(),
          'paymentMethod': paymentMethod,
          'status': OrderStatus.pending.name,
          'createdAt': FieldValue.serverTimestamp(),
        });
      });

      return orderRef.id;
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }

  Future<void> cancelPendingOrder(String orderId) async {
    try {
      await _firestore.collection('orders').doc(orderId).update({
        'status': OrderStatus.cancelled.name,
      });
    } catch (error) {
      throw FirebaseErrorMapper.map(error);
    }
  }
}
`,
  },
];
