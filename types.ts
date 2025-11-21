
export enum PiiType {
  EMAIL = 'EMAIL',
  PHONE = 'PHONE',
  NAME = 'NAME',
  ADDRESS = 'ADDRESS',
  ID_CARD = 'ID_CARD',
  CREDIT_CARD = 'CREDIT_CARD',
  SSN = 'SSN',
  PASSPORT = 'PASSPORT',
  FINANCIAL = 'FINANCIAL',
  OTHER = 'OTHER'
}

export interface DetectedEntity {
  text: string;
  type: PiiType;
  confidence: number;
}

export interface AnalysisResult {
  originalText: string;
  entities: DetectedEntity[];
}

export type FilterSettings = Record<PiiType, boolean>;

export const DEFAULT_SETTINGS: FilterSettings = {
  [PiiType.EMAIL]: true,
  [PiiType.PHONE]: true,
  [PiiType.NAME]: true,
  [PiiType.ADDRESS]: true,
  [PiiType.ID_CARD]: true,
  [PiiType.CREDIT_CARD]: true,
  [PiiType.SSN]: true,
  [PiiType.PASSPORT]: true,
  [PiiType.FINANCIAL]: true,
  [PiiType.OTHER]: false,
};

export const PII_LABELS: Record<PiiType, string> = {
  [PiiType.EMAIL]: 'Email Address',
  [PiiType.PHONE]: 'Phone Number',
  [PiiType.NAME]: 'Person Name',
  [PiiType.ADDRESS]: 'Physical Address',
  [PiiType.ID_CARD]: 'Government ID',
  [PiiType.CREDIT_CARD]: 'Credit Card',
  [PiiType.SSN]: 'SSN',
  [PiiType.PASSPORT]: 'Passport Number',
  [PiiType.FINANCIAL]: 'Financial Info',
  [PiiType.OTHER]: 'Other Sensitive',
};

export const PII_COLORS: Record<PiiType, string> = {
  [PiiType.EMAIL]: 'bg-blue-100 text-blue-800 border-blue-200',
  [PiiType.PHONE]: 'bg-green-100 text-green-800 border-green-200',
  [PiiType.NAME]: 'bg-purple-100 text-purple-800 border-purple-200',
  [PiiType.ADDRESS]: 'bg-orange-100 text-orange-800 border-orange-200',
  [PiiType.ID_CARD]: 'bg-red-100 text-red-800 border-red-200',
  [PiiType.CREDIT_CARD]: 'bg-pink-100 text-pink-800 border-pink-200',
  [PiiType.SSN]: 'bg-rose-100 text-rose-800 border-rose-200',
  [PiiType.PASSPORT]: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  [PiiType.FINANCIAL]: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  [PiiType.OTHER]: 'bg-gray-100 text-gray-800 border-gray-200',
};
