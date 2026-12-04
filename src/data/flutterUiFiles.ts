import {FlutterCodeFile} from './flutterCoreFiles';

export const FLUTTER_UI_AND_PROVIDER_FILES: FlutterCodeFile[] = [
  {
    id: 'auth_provider',
    path: 'lib/providers/auth_provider.dart',
    titleAr: 'مزود حالة المصادقة AuthProvider',
    layer: 'إدارة الحالة',
    language: 'dart',
    summaryAr: 'إدارة حالة المستخدم، التحميل، الأخطاء العربية، والتزامن مع Firebase Auth.',
    content: `import 'dart:async';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/user_model.dart';
import '../services/firebase_auth_service.dart';

class AuthProvider extends ChangeNotifier {
  final FirebaseAuthService _authService;
  StreamSubscription<User?>? _authSub;

  AppUserModel? _profile;
  User? _firebaseUser;
  bool _isLoading = false;
  bool _isInitialized = false;
  String? _errorMessage;

  AuthProvider(this._authService) {
    _authSub = _authService.authStateChanges.listen(_onAuthStateChanged);
  }

  AppUserModel? get profile => _profile;
  User? get firebaseUser => _firebaseUser;
  bool get isAuthenticated => _firebaseUser != null;
  bool get isLoading => _isLoading;
  bool get isInitialized => _isInitialized;
  String? get errorMessage => _errorMessage;

  Future<void> _onAuthStateChanged(User? user) async {
    _firebaseUser = user;
    if (user != null) {
      try {
        _profile = await _authService.fetchUserProfile(
          user.uid,
          fallbackEmail: user.email ?? '',
        );
      } catch (error) {
        _errorMessage = FirebaseErrorMapper.map(error).message;
      }
    } else {
      _profile = null;
    }
    _isInitialized = true;
    notifyListeners();
  }

  void clearError() {
    if (_errorMessage != null) {
      _errorMessage = null;
      notifyListeners();
    }
  }

  Future<bool> signIn({
    required String email,
    required String password,
  }) async {
    _setLoading(true);
    _errorMessage = null;
    try {
      _profile = await _authService.signInWithEmail(
        email: email,
        password: password,
      );
      _firebaseUser = _authService.currentUser;
      return true;
    } catch (error) {
      _errorMessage = FirebaseErrorMapper.map(error).message;
      return false;
    } finally {
      _setLoading(false);
    }
  }

  Future<bool> register({
    required String fullName,
    required String email,
    required String password,
    required String city,
  }) async {
    _setLoading(true);
    _errorMessage = null;
    try {
      _profile = await _authService.registerWithEmail(
        fullName: fullName,
        email: email,
        password: password,
        city: city,
      );
      _firebaseUser = _authService.currentUser;
      return true;
    } catch (error) {
      _errorMessage = FirebaseErrorMapper.map(error).message;
      return false;
    } finally {
      _setLoading(false);
    }
  }

  Future<bool> resetPassword(String email) async {
    _setLoading(true);
    _errorMessage = null;
    try {
      await _authService.sendPasswordReset(email);
      return true;
    } catch (error) {
      _errorMessage = FirebaseErrorMapper.map(error).message;
      return false;
    } finally {
      _setLoading(false);
    }
  }

  Future<bool> updateCity(String city) async {
    final uid = _firebaseUser?.uid;
    if (uid == null) return false;
    _setLoading(true);
    _errorMessage = null;
    try {
      await _authService.updateCity(uid: uid, city: city);
      if (_profile != null) {
        _profile = AppUserModel(
          uid: _profile!.uid,
          fullName: _profile!.fullName,
          email: _profile!.email,
          city: city.trim(),
          createdAt: _profile!.createdAt,
        );
      }
      return true;
    } catch (error) {
      _errorMessage = FirebaseErrorMapper.map(error).message;
      return false;
    } finally {
      _setLoading(false);
    }
  }

  Future<void> signOut() async {
    _setLoading(true);
    try {
      await _authService.signOut();
      _profile = null;
      _firebaseUser = null;
    } catch (error) {
      _errorMessage = FirebaseErrorMapper.map(error).message;
    } finally {
      _setLoading(false);
    }
  }

  void _setLoading(bool value) {
    _isLoading = value;
    notifyListeners();
  }

  @override
  void dispose() {
    _authSub?.cancel();
    super.dispose();
  }
}
`,
  },
  {
    id: 'cart_provider',
    path: 'lib/providers/cart_provider.dart',
    titleAr: 'مزود حقيبة التسوق CartProvider',
    layer: 'إدارة الحالة',
    language: 'dart',
    summaryAr: 'إضافة وتحديث الكميات، حساب الشحن المجاني، وإرسال الطلبات عبر FirestoreOrderService.',
    content: `import 'package:flutter/foundation.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/cart_item_model.dart';
import '../models/perfume_model.dart';
import '../services/firestore_order_service.dart';

class CartProvider extends ChangeNotifier {
  final FirestoreOrderService _orderService;
  final Map<String, CartItemModel> _items = {};

  bool _isSubmitting = false;
  String? _submissionError;

  static const double freeShippingThreshold = 750.0;
  static const double standardShippingFee = 35.0;

  CartProvider(this._orderService);

  List<CartItemModel> get items => _items.values.toList(growable: false);

  int get totalCount =>
      _items.values.fold(0, (sum, item) => sum + item.quantity);

  double get subtotal =>
      _items.values.fold(0.0, (sum, item) => sum + item.lineTotal);

  double get shippingFee =>
      items.isEmpty || subtotal >= freeShippingThreshold
          ? 0.0
          : standardShippingFee;

  double get totalAmount => subtotal + shippingFee;

  bool get isSubmitting => _isSubmitting;
  String? get submissionError => _submissionError;

  void addItem(PerfumeModel perfume, {int volumeMl = 100}) {
    final key = '\${perfume.id}_\$volumeMl';
    final existing = _items[key];
    if (existing != null) {
      if (existing.quantity < perfume.stock) {
        _items[key] = existing.copyWith(quantity: existing.quantity + 1);
      }
    } else if (perfume.isAvailable) {
      _items[key] = CartItemModel(
        perfume: perfume,
        volumeMl: volumeMl,
        quantity: 1,
      );
    }
    notifyListeners();
  }

  void incrementQuantity(String uniqueKey) {
    final existing = _items[uniqueKey];
    if (existing == null) return;
    if (existing.quantity < existing.perfume.stock) {
      _items[uniqueKey] = existing.copyWith(quantity: existing.quantity + 1);
      notifyListeners();
    }
  }

  void decrementQuantity(String uniqueKey) {
    final existing = _items[uniqueKey];
    if (existing == null) return;
    if (existing.quantity > 1) {
      _items[uniqueKey] = existing.copyWith(quantity: existing.quantity - 1);
    } else {
      _items.remove(uniqueKey);
    }
    notifyListeners();
  }

  void removeItem(String uniqueKey) {
    _items.remove(uniqueKey);
    notifyListeners();
  }

  void clearCart() {
    _items.clear();
    notifyListeners();
  }

  Future<String?> submitOrder({
    required String userId,
    required String shippingAddress,
    required String phoneNumber,
    required String paymentMethod,
  }) async {
    _isSubmitting = true;
    _submissionError = null;
    notifyListeners();

    try {
      final orderId = await _orderService.placeOrder(
        userId: userId,
        items: items,
        subtotal: subtotal,
        shippingFee: shippingFee,
        totalAmount: totalAmount,
        shippingAddress: shippingAddress,
        phoneNumber: phoneNumber,
        paymentMethod: paymentMethod,
      );
      _items.clear();
      return orderId;
    } catch (error) {
      _submissionError = FirebaseErrorMapper.map(error).message;
      return null;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }
}
`,
  },
  {
    id: 'luxury_shimmer',
    path: 'lib/widgets/luxury_shimmer.dart',
    titleAr: 'مؤشر التحميل الفاخر Shimmer',
    layer: 'المكونات المشتركة',
    language: 'dart',
    summaryAr: 'هيكل تحميل متحرك متوافق مع ألوان الفحم والذهب أثناء جلب البيانات من Firestore.',
    content: `import 'package:flutter/material.dart';
import '../core/theme/app_theme.dart';

class LuxuryCatalogShimmer extends StatefulWidget {
  const LuxuryCatalogShimmer({super.key});

  @override
  State<LuxuryCatalogShimmer> createState() => _LuxuryCatalogShimmerState();
}

class _LuxuryCatalogShimmerState extends State<LuxuryCatalogShimmer>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        final t = _controller.value;
        return GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: 4,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: 14,
            crossAxisSpacing: 14,
            childAspectRatio: 0.68,
          ),
          itemBuilder: (_, __) {
            return Container(
              decoration: BoxDecoration(
                color: AppTheme.surfaceCharcoal,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0x14F8F9FA)),
              ),
              padding: const EdgeInsetsDirectional.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: _ShimmerBlock(progress: t, radius: 12),
                  ),
                  const SizedBox(height: 12),
                  _ShimmerBlock(progress: t, height: 12, width: 70, radius: 6),
                  const SizedBox(height: 8),
                  _ShimmerBlock(progress: t, height: 16, width: 120, radius: 6),
                  const SizedBox(height: 8),
                  _ShimmerBlock(progress: t, height: 14, width: 65, radius: 6),
                ],
              ),
            );
          },
        );
      },
    );
  }
}

class _ShimmerBlock extends StatelessWidget {
  final double progress;
  final double? height;
  final double? width;
  final double radius;

  const _ShimmerBlock({
    required this.progress,
    this.height,
    this.width,
    required this.radius,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      width: width,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(radius),
        gradient: LinearGradient(
          begin: AlignmentDirectional(-1.0 + progress * 2, 0),
          end: AlignmentDirectional(1.0 + progress * 2, 0),
          colors: const [
            AppTheme.elevatedCharcoal,
            Color(0x33D4AF37),
            AppTheme.elevatedCharcoal,
          ],
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'state_views',
    path: 'lib/widgets/state_views.dart',
    titleAr: 'واجهات الفراغ والخطأ العربية',
    layer: 'المكونات المشتركة',
    language: 'dart',
    summaryAr: 'مكونات أنيقة لحالات عدم وجود بيانات أو حدوث استثناءات Firebase مع زر إعادة المحاولة.',
    content: `import 'package:flutter/material.dart';
import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';

class LuxuryEmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String description;
  final String? actionLabel;
  final VoidCallback? onAction;

  const LuxuryEmptyState({
    super.key,
    required this.icon,
    required this.title,
    required this.description,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsetsDirectional.symmetric(horizontal: 28, vertical: 36),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: AppTheme.surfaceCharcoal,
                border: Border.all(color: AppTheme.hairlineBorder),
              ),
              child: Icon(icon, color: AppTheme.warmGold, size: 32),
            ),
            const SizedBox(height: 18),
            Text(
              title,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            Text(
              description,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 22),
              SizedBox(
                width: 210,
                child: OutlinedButton(
                  onPressed: onAction,
                  child: Text(actionLabel!),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class LuxuryErrorState extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const LuxuryErrorState({
    super.key,
    required this.message,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsetsDirectional.all(24),
        child: Container(
          padding: const EdgeInsetsDirectional.all(22),
          decoration: BoxDecoration(
            color: AppTheme.surfaceCharcoal,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(
              color: AppTheme.errorCrimson.withValues(alpha: 0.45),
            ),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.error_outline_rounded,
                color: AppTheme.errorCrimson,
                size: 38,
              ),
              const SizedBox(height: 14),
              Text(
                'تعذر تحميل البيانات',
                style: Theme.of(context).textTheme.titleMedium,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 8),
              Text(
                message,
                style: Theme.of(context).textTheme.bodyMedium,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 20),
              ElevatedButton.icon(
                onPressed: onRetry,
                icon: const Icon(Icons.refresh_rounded, size: 20),
                label: const Text(AppStrings.retryButton),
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
  {
    id: 'perfume_card',
    path: 'lib/widgets/perfume_card.dart',
    titleAr: 'بطاقة العطر الفاخرة RTL',
    layer: 'المكونات المشتركة',
    language: 'dart',
    summaryAr: 'بطاقة منتج متناسقة بتصميم فحم داكن وذهب دافئ مع زر إضافة سريع للحقيبة.',
    content: `import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';
import '../models/perfume_model.dart';

class PerfumeCard extends StatelessWidget {
  final PerfumeModel perfume;
  final VoidCallback onTap;
  final VoidCallback onQuickAdd;

  const PerfumeCard({
    super.key,
    required this.perfume,
    required this.onTap,
    required this.onQuickAdd,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        decoration: BoxDecoration(
          color: AppTheme.surfaceCharcoal,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: const Color(0x1AF8F9FA)),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: Stack(
                fit: StackFit.expand,
                children: [
                  CachedNetworkImage(
                    imageUrl: perfume.imageUrl,
                    fit: BoxFit.cover,
                    placeholder: (_, __) => Container(
                      color: AppTheme.elevatedCharcoal,
                      child: const Center(
                        child: Icon(
                          Icons.spa_outlined,
                          color: AppTheme.warmGold,
                          size: 28,
                        ),
                      ),
                    ),
                    errorWidget: (_, __, ___) => Container(
                      color: AppTheme.elevatedCharcoal,
                      child: const Center(
                        child: Icon(
                          Icons.auto_awesome_outlined,
                          color: AppTheme.warmGold,
                          size: 32,
                        ),
                      ),
                    ),
                  ),
                  PositionedDirectional(
                    top: 10,
                    start: 10,
                    child: Container(
                      padding: const EdgeInsetsDirectional.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: AppTheme.deepCharcoal.withValues(alpha: 0.78),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.star_rounded,
                            color: AppTheme.warmGold,
                            size: 14,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            perfume.rating.toStringAsFixed(1),
                            style: const TextStyle(
                              color: AppTheme.offWhite,
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsetsDirectional.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    perfume.category,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: AppTheme.warmGold,
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    perfume.nameAr,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontSize: 14,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '\${perfume.price100ml.toStringAsFixed(0)} \${AppStrings.currency}',
                        style: const TextStyle(
                          color: AppTheme.offWhite,
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      InkWell(
                        onTap: perfume.isAvailable ? onQuickAdd : null,
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          width: 34,
                          height: 34,
                          decoration: BoxDecoration(
                            color: perfume.isAvailable
                                ? AppTheme.warmGold
                                : AppTheme.elevatedCharcoal,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Icon(
                            Icons.add_shopping_cart_rounded,
                            size: 18,
                            color: perfume.isAvailable
                                ? AppTheme.deepCharcoal
                                : AppTheme.softGray,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'splash_screen',
    path: 'lib/screens/splash_screen.dart',
    titleAr: 'شاشة البداية وبوابة المصادقة',
    layer: 'الشاشات (UI)',
    language: 'dart',
    summaryAr: 'عرض الشعار الذهبي الفاخر ثم التوجيه التلقائي إلى المتجر أو شاشة تسجيل الدخول.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';
import '../providers/auth_provider.dart';
import 'auth_screen.dart';
import 'home_screen.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<double> _fadeAnimation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
    _fadeAnimation = CurvedAnimation(parent: _controller, curve: Curves.easeOut);
    _controller.forward();
    _navigateWhenReady();
  }

  Future<void> _navigateWhenReady() async {
    await Future.delayed(const Duration(milliseconds: 1500));
    if (!mounted) return;
    final auth = context.read<AuthProvider>();
    final destination = auth.isAuthenticated
        ? const HomeScreen()
        : const AuthScreen();

    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => destination),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.deepCharcoal,
      body: FadeTransition(
        opacity: _fadeAnimation,
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 88,
                height: 88,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: AppTheme.warmGold, width: 1.5),
                  color: AppTheme.surfaceCharcoal,
                ),
                child: const Icon(
                  Icons.auto_awesome_outlined,
                  color: AppTheme.warmGold,
                  size: 38,
                ),
              ),
              const SizedBox(height: 22),
              Text(
                AppStrings.brandName,
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      color: AppTheme.warmGold,
                      letterSpacing: 0.4,
                    ),
              ),
              const SizedBox(height: 8),
              Text(
                AppStrings.brandTagline,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 36),
              const SizedBox(
                width: 26,
                height: 26,
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: AppTheme.warmGold,
                ),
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
  {
    id: 'auth_screen',
    path: 'lib/screens/auth_screen.dart',
    titleAr: 'شاشة تسجيل الدخول وإنشاء الحساب',
    layer: 'الشاشات (UI)',
    language: 'dart',
    summaryAr: 'نماذج دخول وتسجيل واستعادة كلمة مرور كاملة بالعربية مع التحقق من المدخلات.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';
import '../providers/auth_provider.dart';
import 'home_screen.dart';

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _cityController = TextEditingController(text: 'الرياض');

  bool _isRegisterMode = false;
  bool _obscurePassword = true;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _cityController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final form = _formKey.currentState;
    if (form == null || !form.validate()) return;

    final auth = context.read<AuthProvider>();
    final success = _isRegisterMode
        ? await auth.register(
            fullName: _nameController.text,
            email: _emailController.text,
            password: _passwordController.text,
            city: _cityController.text,
          )
        : await auth.signIn(
            email: _emailController.text,
            password: _passwordController.text,
          );

    if (success && mounted) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const HomeScreen()),
      );
    }
  }

  Future<void> _handleForgotPassword() async {
    final email = _emailController.text.trim();
    if (email.isEmpty || !email.contains('@')) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('أدخل بريدك الإلكتروني أولاً لاستلام رابط الاستعادة.'),
        ),
      );
      return;
    }

    final auth = context.read<AuthProvider>();
    final sent = await auth.resetPassword(email);
    if (!mounted) return;
    if (sent) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsetsDirectional.all(24),
          child: Consumer<AuthProvider>(
            builder: (context, auth, _) {
              return Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SizedBox(height: 24),
                    const Icon(
                      Icons.auto_awesome_outlined,
                      color: AppTheme.warmGold,
                      size: 42,
                    ),
                    const SizedBox(height: 16),
                    Text(
                      _isRegisterMode ? 'انضم إلى دار النور' : 'مرحباً بعودتك',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      AppStrings.brandTagline,
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    const SizedBox(height: 28),
                    if (auth.errorMessage != null) ...[
                      Container(
                        padding: const EdgeInsetsDirectional.all(14),
                        decoration: BoxDecoration(
                          color: AppTheme.errorCrimson.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(12),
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
                                auth.errorMessage!,
                                style: const TextStyle(
                                  color: AppTheme.offWhite,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 18),
                    ],
                    if (_isRegisterMode) ...[
                      TextFormField(
                        controller: _nameController,
                        textInputAction: TextInputAction.next,
                        decoration: const InputDecoration(
                          labelText: 'الاسم الكامل',
                          prefixIcon: Icon(Icons.person_outline_rounded),
                        ),
                        validator: (val) => (val == null || val.trim().length < 2)
                            ? 'يرجى إدخال الاسم الكامل'
                            : null,
                      ),
                      const SizedBox(height: 14),
                    ],
                    TextFormField(
                      controller: _emailController,
                      keyboardType: TextInputType.emailAddress,
                      textDirection: TextDirection.ltr,
                      textAlign: TextAlign.right,
                      textInputAction: TextInputAction.next,
                      decoration: const InputDecoration(
                        labelText: 'البريد الإلكتروني',
                        prefixIcon: Icon(Icons.email_outlined),
                      ),
                      validator: (val) =>
                          (val == null || !val.contains('@'))
                              ? 'يرجى إدخال بريد إلكتروني صحيح'
                              : null,
                    ),
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _passwordController,
                      obscureText: _obscurePassword,
                      textDirection: TextDirection.ltr,
                      textAlign: TextAlign.right,
                      decoration: InputDecoration(
                        labelText: 'كلمة المرور',
                        prefixIcon: const Icon(Icons.lock_outline_rounded),
                        suffixIcon: IconButton(
                          icon: Icon(
                            _obscurePassword
                                ? Icons.visibility_outlined
                                : Icons.visibility_off_outlined,
                          ),
                          onPressed: () {
                            setState(() {
                              _obscurePassword = !_obscurePassword;
                            });
                          },
                        ),
                      ),
                      validator: (val) => (val == null || val.length < 6)
                          ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'
                          : null,
                    ),
                    if (_isRegisterMode) ...[
                      const SizedBox(height: 14),
                      TextFormField(
                        controller: _cityController,
                        decoration: const InputDecoration(
                          labelText: 'المدينة',
                          prefixIcon: Icon(Icons.location_city_outlined),
                        ),
                        validator: (val) => (val == null || val.trim().isEmpty)
                            ? 'يرجى تحديد المدينة'
                            : null,
                      ),
                    ] else ...[
                      Align(
                        alignment: AlignmentDirectional.centerStart,
                        child: TextButton(
                          onPressed: auth.isLoading ? null : _handleForgotPassword,
                          child: const Text('نسيت كلمة المرور؟'),
                        ),
                      ),
                    ],
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: auth.isLoading ? null : _submit,
                      child: auth.isLoading
                          ? const SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                strokeWidth: 2.2,
                                color: AppTheme.deepCharcoal,
                              ),
                            )
                          : Text(_isRegisterMode ? 'إنشاء الحساب' : 'تسجيل الدخول'),
                    ),
                    const SizedBox(height: 16),
                    TextButton(
                      onPressed: auth.isLoading
                          ? null
                          : () {
                              auth.clearError();
                              setState(() {
                                _isRegisterMode = !_isRegisterMode;
                              });
                            },
                      child: Text(
                        _isRegisterMode
                            ? 'لديك حساب بالفعل؟ سجّل الدخول'
                            : 'مستخدم جديد؟ أنشئ حسابك الفاخر',
                        style: const TextStyle(color: AppTheme.warmGold),
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'home_screen',
    path: 'lib/screens/home_screen.dart',
    titleAr: 'الشاشة الرئيسية وكتالوج العطور',
    layer: 'الشاشات (UI)',
    language: 'dart',
    summaryAr: 'بث Firestore مباشر مع البحث، التصنيفات، شريط التنقل السفلي، وحالات التحميل والفراغ والخطأ.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';
import '../core/utils/firebase_error_mapper.dart';
import '../models/perfume_model.dart';
import '../providers/cart_provider.dart';
import '../services/firestore_perfume_service.dart';
import '../widgets/luxury_shimmer.dart';
import '../widgets/perfume_card.dart';
import '../widgets/state_views.dart';
import 'cart_screen.dart';
import 'orders_screen.dart';
import 'perfume_detail_screen.dart';
import 'profile_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _currentTab = 0;

  @override
  Widget build(BuildContext context) {
    final pages = [
      const _BoutiqueCatalogTab(),
      const OrdersScreen(),
      const ProfileScreen(),
    ];

    return Scaffold(
      body: IndexedStack(
        index: _currentTab,
        children: pages,
      ),
      bottomNavigationBar: NavigationBar(
        backgroundColor: AppTheme.surfaceCharcoal,
        indicatorColor: AppTheme.warmGold.withValues(alpha: 0.18),
        selectedIndex: _currentTab,
        onDestinationSelected: (index) => setState(() => _currentTab = index),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.storefront_outlined),
            selectedIcon: Icon(Icons.storefront_rounded, color: AppTheme.warmGold),
            label: AppStrings.navBoutique,
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long_rounded, color: AppTheme.warmGold),
            label: AppStrings.navOrders,
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded, color: AppTheme.warmGold),
            label: AppStrings.navProfile,
          ),
        ],
      ),
    );
  }
}

class _BoutiqueCatalogTab extends StatefulWidget {
  const _BoutiqueCatalogTab();

  @override
  State<_BoutiqueCatalogTab> createState() => _BoutiqueCatalogTabState();
}

class _BoutiqueCatalogTabState extends State<_BoutiqueCatalogTab> {
  String _selectedCategory = AppStrings.categories.first;
  String _searchQuery = '';
  int _streamRefreshKey = 0;
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final perfumeService = context.read<FirestorePerfumeService>();

    return SafeArea(
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(20, 16, 20, 12),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      AppStrings.brandName,
                      style: Theme.of(context).textTheme.titleLarge?.copyWith(
                            color: AppTheme.warmGold,
                          ),
                    ),
                    Text(
                      'تشكيلة الإصدارات الملكية',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            fontSize: 12,
                          ),
                    ),
                  ],
                ),
                Consumer<CartProvider>(
                  builder: (context, cart, _) {
                    return IconButton(
                      onPressed: () {
                        Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const CartScreen()),
                        );
                      },
                      icon: Badge(
                        isLabelVisible: cart.totalCount > 0,
                        backgroundColor: AppTheme.warmGold,
                        textColor: AppTheme.deepCharcoal,
                        label: Text('\${cart.totalCount}'),
                        child: const Icon(
                          Icons.shopping_bag_outlined,
                          color: AppTheme.offWhite,
                        ),
                      ),
                    );
                  },
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsetsDirectional.symmetric(horizontal: 20),
            child: TextField(
              controller: _searchController,
              onChanged: (value) => setState(() => _searchQuery = value.trim()),
              decoration: InputDecoration(
                hintText: AppStrings.searchHint,
                prefixIcon: const Icon(Icons.search_rounded, color: AppTheme.warmGold),
                suffixIcon: _searchQuery.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.close_rounded, size: 18),
                        onPressed: () {
                          _searchController.clear();
                          setState(() => _searchQuery = '');
                        },
                      )
                    : null,
              ),
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            height: 40,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsetsDirectional.symmetric(horizontal: 20),
              itemCount: AppStrings.categories.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final category = AppStrings.categories[index];
                final selected = category == _selectedCategory;
                return ChoiceChip(
                  label: Text(category),
                  selected: selected,
                  showCheckmark: false,
                  selectedColor: AppTheme.warmGold,
                  backgroundColor: AppTheme.surfaceCharcoal,
                  labelStyle: TextStyle(
                    color: selected ? AppTheme.deepCharcoal : AppTheme.offWhite,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                    fontSize: 13,
                  ),
                  side: BorderSide(
                    color: selected
                        ? AppTheme.warmGold
                        : const Color(0x1AF8F9FA),
                  ),
                  onSelected: (_) => setState(() => _selectedCategory = category),
                );
              },
            ),
          ),
          const SizedBox(height: 14),
          Expanded(
            child: StreamBuilder<List<PerfumeModel>>(
              key: ValueKey('\$_selectedCategory_\$_streamRefreshKey'),
              stream: perfumeService.watchPerfumes(category: _selectedCategory),
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Padding(
                    padding: EdgeInsetsDirectional.symmetric(horizontal: 20),
                    child: LuxuryCatalogShimmer(),
                  );
                }

                if (snapshot.hasError) {
                  final mapped = FirebaseErrorMapper.map(snapshot.error!);
                  return LuxuryErrorState(
                    message: mapped.message,
                    onRetry: () => setState(() => _streamRefreshKey++),
                  );
                }

                final allItems = snapshot.data ?? const <PerfumeModel>[];
                final filtered = _searchQuery.isEmpty
                    ? allItems
                    : allItems.where((item) {
                        final q = _searchQuery.toLowerCase();
                        return item.nameAr.contains(_searchQuery) ||
                            item.nameEn.toLowerCase().contains(q) ||
                            item.shortDescription.contains(_searchQuery);
                      }).toList();

                if (filtered.isEmpty) {
                  return LuxuryEmptyState(
                    icon: Icons.spa_outlined,
                    title: AppStrings.emptyCatalogTitle,
                    description: AppStrings.emptyCatalogBody,
                    actionLabel: 'عرض جميع العطور',
                    onAction: () {
                      _searchController.clear();
                      setState(() {
                        _searchQuery = '';
                        _selectedCategory = AppStrings.categories.first;
                      });
                    },
                  );
                }

                return GridView.builder(
                  padding: const EdgeInsetsDirectional.fromSTEB(20, 4, 20, 24),
                  itemCount: filtered.length,
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    mainAxisSpacing: 14,
                    crossAxisSpacing: 14,
                    childAspectRatio: 0.68,
                  ),
                  itemBuilder: (context, index) {
                    final perfume = filtered[index];
                    return PerfumeCard(
                      perfume: perfume,
                      onTap: () {
                        Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => PerfumeDetailScreen(perfume: perfume),
                          ),
                        );
                      },
                      onQuickAdd: () {
                        context.read<CartProvider>().addItem(perfume);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('تمت إضافة "\${perfume.nameAr}" إلى الحقيبة'),
                            duration: const Duration(seconds: 2),
                          ),
                        );
                      },
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
`,
  },
  {
    id: 'perfume_detail_screen',
    path: 'lib/screens/perfume_detail_screen.dart',
    titleAr: 'شاشة تفاصيل العطر والهرم العطري',
    layer: 'الشاشات (UI)',
    language: 'dart',
    summaryAr: 'عرض تفاصيل العطر وقصته ومكوناته العطرية الثلاثية مع اختيار الحجم والإضافة للحقيبة.',
    content: `import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';
import '../models/perfume_model.dart';
import '../providers/cart_provider.dart';

class PerfumeDetailScreen extends StatefulWidget {
  final PerfumeModel perfume;

  const PerfumeDetailScreen({
    super.key,
    required this.perfume,
  });

  @override
  State<PerfumeDetailScreen> createState() => _PerfumeDetailScreenState();
}

class _PerfumeDetailScreenState extends State<PerfumeDetailScreen> {
  int _selectedVolume = 100;

  @override
  Widget build(BuildContext context) {
    final perfume = widget.perfume;
    final activePrice = perfume.priceForVolume(_selectedVolume);

    return Scaffold(
      appBar: AppBar(
        title: Text(perfume.nameAr),
      ),
      body: Column(
        children: [
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsetsDirectional.fromSTEB(20, 8, 20, 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(22),
                    child: AspectRatio(
                      aspectRatio: 4 / 3,
                      child: CachedNetworkImage(
                        imageUrl: perfume.imageUrl,
                        fit: BoxFit.cover,
                        errorWidget: (_, __, ___) => Container(
                          color: AppTheme.surfaceCharcoal,
                          child: const Icon(
                            Icons.auto_awesome_outlined,
                            color: AppTheme.warmGold,
                            size: 48,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    '\${perfume.category} · \${perfume.concentration}',
                    style: const TextStyle(
                      color: AppTheme.warmGold,
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          perfume.nameAr,
                          style: Theme.of(context).textTheme.headlineMedium,
                        ),
                      ),
                      Text(
                        '\${activePrice.toStringAsFixed(0)} \${AppStrings.currency}',
                        style: const TextStyle(
                          color: AppTheme.warmGold,
                          fontSize: 22,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    perfume.story,
                    style: Theme.of(context).textTheme.bodyLarge,
                  ),
                  const SizedBox(height: 22),
                  Text(
                    'اختر حجم العبوة',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: _VolumeOption(
                          label: '50 مل',
                          price: perfume.price50ml,
                          selected: _selectedVolume == 50,
                          onTap: () => setState(() => _selectedVolume = 50),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _VolumeOption(
                          label: '100 مل',
                          price: perfume.price100ml,
                          selected: _selectedVolume == 100,
                          onTap: () => setState(() => _selectedVolume = 100),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),
                  Text(
                    'الهرم العطري',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  const SizedBox(height: 12),
                  _NotePyramidTile(
                    title: AppStrings.topNotesTitle,
                    notes: perfume.notes.top,
                  ),
                  const SizedBox(height: 10),
                  _NotePyramidTile(
                    title: AppStrings.heartNotesTitle,
                    notes: perfume.notes.heart,
                  ),
                  const SizedBox(height: 10),
                  _NotePyramidTile(
                    title: AppStrings.baseNotesTitle,
                    notes: perfume.notes.base,
                  ),
                ],
              ),
            ),
          ),
          SafeArea(
            top: false,
            child: Container(
              padding: const EdgeInsetsDirectional.fromSTEB(20, 12, 20, 16),
              decoration: const BoxDecoration(
                color: AppTheme.surfaceCharcoal,
                border: Border(top: BorderSide(color: Color(0x1AF8F9FA))),
              ),
              child: ElevatedButton(
                onPressed: perfume.isAvailable
                    ? () {
                        context.read<CartProvider>().addItem(
                              perfume,
                              volumeMl: _selectedVolume,
                            );
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              'تمت إضافة \${perfume.nameAr} (\$_selectedVolume مل) إلى الحقيبة',
                            ),
                          ),
                        );
                        Navigator.of(context).pop();
                      }
                    : null,
                child: Text(
                  perfume.isAvailable
                      ? '\${AppStrings.addToCart} — \${activePrice.toStringAsFixed(0)} \${AppStrings.currency}'
                      : AppStrings.outOfStock,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _VolumeOption extends StatelessWidget {
  final String label;
  final double price;
  final bool selected;
  final VoidCallback onTap;

  const _VolumeOption({
    required this.label,
    required this.price,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Container(
        padding: const EdgeInsetsDirectional.symmetric(vertical: 14, horizontal: 16),
        decoration: BoxDecoration(
          color: selected
              ? AppTheme.warmGold.withValues(alpha: 0.14)
              : AppTheme.surfaceCharcoal,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? AppTheme.warmGold : const Color(0x1AF8F9FA),
            width: selected ? 1.4 : 1,
          ),
        ),
        child: Column(
          children: [
            Text(
              label,
              style: TextStyle(
                color: selected ? AppTheme.warmGold : AppTheme.offWhite,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              '\${price.toStringAsFixed(0)} \${AppStrings.currency}',
              style: const TextStyle(color: AppTheme.softGray, fontSize: 12),
            ),
          ],
        ),
      ),
    );
  }
}

class _NotePyramidTile extends StatelessWidget {
  final String title;
  final List<String> notes;

  const _NotePyramidTile({
    required this.title,
    required this.notes,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsetsDirectional.all(14),
      decoration: BoxDecoration(
        color: AppTheme.surfaceCharcoal,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0x14F8F9FA)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              color: AppTheme.warmGold,
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            notes.join(' · '),
            style: Theme.of(context).textTheme.bodyLarge?.copyWith(fontSize: 14),
          ),
        ],
      ),
    );
  }
}
`,
  },
  {
    id: 'cart_screen',
    path: 'lib/screens/cart_screen.dart',
    titleAr: 'شاشة الحقيبة وإتمام الطلب',
    layer: 'الشاشات (UI)',
    language: 'dart',
    summaryAr: 'تعديل الكميات، نموذج عنوان التوصيل، وتأكيد الطلب مباشرة في Firestore.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';
import '../providers/auth_provider.dart';
import '../providers/cart_provider.dart';
import '../widgets/state_views.dart';

class CartScreen extends StatefulWidget {
  const CartScreen({super.key});

  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  final _formKey = GlobalKey<FormState>();
  final _addressController = TextEditingController();
  final _phoneController = TextEditingController();
  String _paymentMethod = 'الدفع عند الاستلام';

  @override
  void dispose() {
    _addressController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  Future<void> _checkout() async {
    final form = _formKey.currentState;
    if (form == null || !form.validate()) return;

    final userId = context.read<AuthProvider>().firebaseUser?.uid;
    if (userId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('يرجى تسجيل الدخول لإتمام الطلب.')),
      );
      return;
    }

    final cart = context.read<CartProvider>();
    final orderId = await cart.submitOrder(
      userId: userId,
      shippingAddress: _addressController.text,
      phoneNumber: _phoneController.text,
      paymentMethod: _paymentMethod,
    );

    if (!mounted) return;
    if (orderId != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('تم تأكيد طلبك بنجاح رقم: \${orderId.substring(0, 6)}'),
        ),
      );
      Navigator.of(context).pop();
    } else if (cart.submissionError != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(cart.submissionError!)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text(AppStrings.cartTitle)),
      body: Consumer<CartProvider>(
        builder: (context, cart, _) {
          if (cart.items.isEmpty) {
            return LuxuryEmptyState(
              icon: Icons.shopping_bag_outlined,
              title: AppStrings.emptyCartTitle,
              description: AppStrings.emptyCartBody,
              actionLabel: 'العودة للتسوق',
              onAction: () => Navigator.of(context).pop(),
            );
          }

          return SingleChildScrollView(
            padding: const EdgeInsetsDirectional.all(20),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  ...cart.items.map((item) {
                    return Padding(
                      padding: const EdgeInsetsDirectional.only(bottom: 12),
                      child: Container(
                        padding: const EdgeInsetsDirectional.all(14),
                        decoration: BoxDecoration(
                          color: AppTheme.surfaceCharcoal,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0x1AF8F9FA)),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    item.perfume.nameAr,
                                    style: Theme.of(context).textTheme.titleMedium,
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '\${item.volumeMl} مل · \${item.unitPrice.toStringAsFixed(0)} \${AppStrings.currency}',
                                    style: Theme.of(context).textTheme.bodyMedium,
                                  ),
                                ],
                              ),
                            ),
                            Row(
                              children: [
                                IconButton(
                                  onPressed: () =>
                                      cart.decrementQuantity(item.uniqueKey),
                                  icon: const Icon(Icons.remove_circle_outline),
                                ),
                                Text(
                                  '\${item.quantity}',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 15,
                                  ),
                                ),
                                IconButton(
                                  onPressed: () =>
                                      cart.incrementQuantity(item.uniqueKey),
                                  icon: const Icon(
                                    Icons.add_circle_outline,
                                    color: AppTheme.warmGold,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    );
                  }),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: _addressController,
                    maxLines: 2,
                    decoration: const InputDecoration(
                      labelText: 'عنوان التوصيل التفصيلي',
                      prefixIcon: Icon(Icons.location_on_outlined),
                    ),
                    validator: (v) => (v == null || v.trim().length < 6)
                        ? 'يرجى كتابة عنوان واضح للتوصيل'
                        : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: _phoneController,
                    keyboardType: TextInputType.phone,
                    textDirection: TextDirection.ltr,
                    textAlign: TextAlign.right,
                    decoration: const InputDecoration(
                      labelText: 'رقم الجوال للتواصل',
                      prefixIcon: Icon(Icons.phone_outlined),
                    ),
                    validator: (v) => (v == null || v.trim().length < 8)
                        ? 'يرجى إدخال رقم جوال صحيح'
                        : null,
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: _paymentMethod,
                    dropdownColor: AppTheme.surfaceCharcoal,
                    decoration: const InputDecoration(
                      labelText: 'وسيلة الدفع',
                      prefixIcon: Icon(Icons.payments_outlined),
                    ),
                    items: const [
                      DropdownMenuItem(
                        value: 'الدفع عند الاستلام',
                        child: Text('الدفع عند الاستلام'),
                      ),
                      DropdownMenuItem(
                        value: 'بطاقة مدى / ائتمانية',
                        child: Text('بطاقة مدى / ائتمانية'),
                      ),
                    ],
                    onChanged: (value) {
                      if (value != null) {
                        setState(() => _paymentMethod = value);
                      }
                    },
                  ),
                  const SizedBox(height: 20),
                  Container(
                    padding: const EdgeInsetsDirectional.all(16),
                    decoration: BoxDecoration(
                      color: AppTheme.surfaceCharcoal,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppTheme.hairlineBorder),
                    ),
                    child: Column(
                      children: [
                        _SummaryRow(
                          label: 'المجموع الفرعي',
                          value: '\${cart.subtotal.toStringAsFixed(0)} \${AppStrings.currency}',
                        ),
                        const SizedBox(height: 8),
                        _SummaryRow(
                          label: 'رسوم التوصيل',
                          value: cart.shippingFee == 0
                              ? 'مجاني'
                              : '\${cart.shippingFee.toStringAsFixed(0)} \${AppStrings.currency}',
                        ),
                        const Divider(height: 20),
                        _SummaryRow(
                          label: 'الإجمالي النهائي',
                          value: '\${cart.totalAmount.toStringAsFixed(0)} \${AppStrings.currency}',
                          highlight: true,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
                  ElevatedButton(
                    onPressed: cart.isSubmitting ? null : _checkout,
                    child: cart.isSubmitting
                        ? const SizedBox(
                            width: 22,
                            height: 22,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.2,
                              color: AppTheme.deepCharcoal,
                            ),
                          )
                        : const Text(AppStrings.confirmOrder),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  final String label;
  final String value;
  final bool highlight;

  const _SummaryRow({
    required this.label,
    required this.value,
    this.highlight = false,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            color: highlight ? AppTheme.offWhite : AppTheme.softGray,
            fontWeight: highlight ? FontWeight.w700 : FontWeight.w500,
          ),
        ),
        Text(
          value,
          style: TextStyle(
            color: highlight ? AppTheme.warmGold : AppTheme.offWhite,
            fontWeight: FontWeight.w700,
            fontSize: highlight ? 17 : 14,
          ),
        ),
      ],
    );
  }
}
`,
  },
  {
    id: 'orders_screen',
    path: 'lib/screens/orders_screen.dart',
    titleAr: 'شاشة متابعة الطلبات',
    layer: 'الشاشات (UI)',
    language: 'dart',
    summaryAr: 'بث مباشر لطلبات العميل مع دعم إلغاء الطلبات قيد المراجعة وحالات الفراغ والخطأ.',
    content: `import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';
import '../core/utils/firebase_error_mapper.dart';
import '../models/order_model.dart';
import '../providers/auth_provider.dart';
import '../services/firestore_order_service.dart';
import '../widgets/state_views.dart';

class OrdersScreen extends StatefulWidget {
  const OrdersScreen({super.key});

  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends State<OrdersScreen> {
  int _refreshSeed = 0;

  @override
  Widget build(BuildContext context) {
    final userId = context.watch<AuthProvider>().firebaseUser?.uid;
    if (userId == null) {
      return const SafeArea(
        child: LuxuryEmptyState(
          icon: Icons.lock_outline_rounded,
          title: 'سجّل الدخول لمتابعة طلباتك',
          description: 'يمكنك استعراض سجل طلباتك وحالة الشحن بعد تسجيل الدخول.',
        ),
      );
    }

    final orderService = context.read<FirestoreOrderService>();

    return Scaffold(
      appBar: AppBar(title: const Text(AppStrings.navOrders)),
      body: StreamBuilder<List<OrderModel>>(
        key: ValueKey('\${userId}_\$_refreshSeed'),
        stream: orderService.watchUserOrders(userId),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(
              child: CircularProgressIndicator(color: AppTheme.warmGold),
            );
          }

          if (snapshot.hasError) {
            final mapped = FirebaseErrorMapper.map(snapshot.error!);
            return LuxuryErrorState(
              message: mapped.message,
              onRetry: () => setState(() => _refreshSeed++),
            );
          }

          final orders = snapshot.data ?? const <OrderModel>[];
          if (orders.isEmpty) {
            return const LuxuryEmptyState(
              icon: Icons.receipt_long_outlined,
              title: AppStrings.emptyOrdersTitle,
              description: AppStrings.emptyOrdersBody,
            );
          }

          return ListView.separated(
            padding: const EdgeInsetsDirectional.all(20),
            itemCount: orders.length,
            separatorBuilder: (_, __) => const SizedBox(height: 14),
            itemBuilder: (context, index) {
              final order = orders[index];
              final formattedDate =
                  DateFormat('dd MMMM yyyy · HH:mm', 'ar').format(order.createdAt);

              return Container(
                padding: const EdgeInsetsDirectional.all(16),
                decoration: BoxDecoration(
                  color: AppTheme.surfaceCharcoal,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0x1AF8F9FA)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'طلب #\${order.id.substring(0, 6).toUpperCase()}',
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        Text(
                          order.status.labelAr,
                          style: TextStyle(
                            color: order.status == OrderStatus.cancelled
                                ? AppTheme.errorCrimson
                                : AppTheme.warmGold,
                            fontWeight: FontWeight.w700,
                            fontSize: 13,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      formattedDate,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontSize: 12),
                    ),
                    const Divider(height: 22),
                    ...order.items.map(
                      (item) => Padding(
                        padding: const EdgeInsetsDirectional.only(bottom: 6),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text('\${item.nameAr} (\${item.volumeMl} مل) × \${item.quantity}'),
                            Text(
                              '\${(item.unitPrice * item.quantity).toStringAsFixed(0)} \${AppStrings.currency}',
                              style: const TextStyle(fontWeight: FontWeight.w600),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const Divider(height: 20),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('الإجمالي'),
                        Text(
                          '\${order.totalAmount.toStringAsFixed(0)} \${AppStrings.currency}',
                          style: const TextStyle(
                            color: AppTheme.warmGold,
                            fontWeight: FontWeight.w700,
                            fontSize: 16,
                          ),
                        ),
                      ],
                    ),
                    if (order.status == OrderStatus.pending) ...[
                      const SizedBox(height: 12),
                      OutlinedButton(
                        onPressed: () async {
                          try {
                            await orderService.cancelPendingOrder(order.id);
                          } catch (error) {
                            if (!context.mounted) return;
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(FirebaseErrorMapper.map(error).message),
                              ),
                            );
                          }
                        },
                        child: const Text('إلغاء الطلب'),
                      ),
                    ],
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }
}
`,
  },
  {
    id: 'profile_screen',
    path: 'lib/screens/profile_screen.dart',
    titleAr: 'شاشة الملف الشخصي والإعدادات',
    layer: 'الشاشات (UI)',
    language: 'dart',
    summaryAr: 'عرض بيانات العضو وتحديث المدينة وتسجيل الخروج الآمن.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/constants/app_strings.dart';
import '../core/theme/app_theme.dart';
import '../providers/auth_provider.dart';
import 'auth_screen.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  Future<void> _editCityDialog(BuildContext context, String currentCity) async {
    final controller = TextEditingController(text: currentCity);
    final updated = await showDialog<String>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          backgroundColor: AppTheme.surfaceCharcoal,
          title: const Text('تحديث مدينة التوصيل'),
          content: TextField(
            controller: controller,
            decoration: const InputDecoration(labelText: 'المدينة'),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('إلغاء'),
            ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(controller.text),
              child: const Text(
                'حفظ',
                style: TextStyle(color: AppTheme.warmGold),
              ),
            ),
          ],
        );
      },
    );

    if (updated != null && updated.trim().isNotEmpty && context.mounted) {
      await context.read<AuthProvider>().updateCity(updated);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text(AppStrings.navProfile)),
      body: Consumer<AuthProvider>(
        builder: (context, auth, _) {
          final user = auth.profile;

          return ListView(
            padding: const EdgeInsetsDirectional.all(20),
            children: [
              Container(
                padding: const EdgeInsetsDirectional.all(20),
                decoration: BoxDecoration(
                  color: AppTheme.surfaceCharcoal,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: AppTheme.hairlineBorder),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 56,
                      height: 56,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppTheme.elevatedCharcoal,
                      ),
                      child: const Icon(
                        Icons.person_rounded,
                        color: AppTheme.warmGold,
                        size: 28,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            user?.fullName ?? 'زائر دار النور',
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            user?.email ?? 'لم يتم تسجيل الدخول',
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              ListTile(
                tileColor: AppTheme.surfaceCharcoal,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
                leading: const Icon(
                  Icons.location_city_outlined,
                  color: AppTheme.warmGold,
                ),
                title: const Text('مدينة التوصيل الافتراضية'),
                subtitle: Text(user?.city ?? 'الرياض'),
                trailing: const Icon(Icons.edit_outlined, size: 18),
                onTap: user != null
                    ? () => _editCityDialog(context, user.city)
                    : null,
              ),
              const SizedBox(height: 28),
              OutlinedButton.icon(
                onPressed: () async {
                  await auth.signOut();
                  if (context.mounted) {
                    Navigator.of(context).pushAndRemoveUntil(
                      MaterialPageRoute(builder: (_) => const AuthScreen()),
                      (_) => false,
                    );
                  }
                },
                icon: const Icon(Icons.logout_rounded),
                label: const Text('تسجيل الخروج'),
              ),
            ],
          );
        },
      ),
    );
  }
}
`,
  },
];
