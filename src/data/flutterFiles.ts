import {FLUTTER_CUSTOMER_FILES} from './flutterCustomerFiles';
import {FLUTTER_MERCHANT_FILES} from './flutterMerchantFiles';
import {FLUTTER_PART1_FILES, type FlutterCodeFile} from './flutterPart1Files';
import {FLUTTER_SECURITY_FILES} from './flutterSecurityFiles';

export type FlutterLayer = FlutterCodeFile['layer'];

export interface CombinedFlutterCodeFile extends FlutterCodeFile {}

export const ALL_FLUTTER_FILES: CombinedFlutterCodeFile[] = [
  ...FLUTTER_PART1_FILES,
  ...FLUTTER_MERCHANT_FILES,
  ...FLUTTER_CUSTOMER_FILES,
  ...FLUTTER_SECURITY_FILES,
];

export const FLUTTER_LAYERS: FlutterLayer[] = [
  'إعداد المشروع',
  'النواة والثيم',
  'النماذج (Models)',
  'خدمات Firebase',
  'مصادقة Google والهاتف (Auth)',
  'واجهة التاجر (Merchant)',
  'واجهة الزبون (Customer)',
  'قواعد الأمان (Security)',
];
