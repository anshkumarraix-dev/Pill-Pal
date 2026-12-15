export type SupportedLanguage = 'en' | 'es' | 'fr' | 'pt' | 'hi' | 'ar';

export type LocalizedText = Record<SupportedLanguage, string>;

export type TranslationReviewMap = Record<SupportedLanguage, boolean>;

export type InstructionPictogramId =
  | 'with-food'
  | 'empty-stomach'
  | 'morning'
  | 'afternoon'
  | 'night'
  | 'before-sleep'
  | 'twice-daily'
  | 'with-water'
  | 'no-alcohol'
  | 'may-cause-drowsiness'
  | 'avoid-driving'
  | 'shake-well'
  | 'keep-cold'
  | 'keep-away-from-children'
  | 'complete-the-course'
  | 'do-not-crush';

export type DosageFormId =
  | 'tablet'
  | 'capsule'
  | 'liquid'
  | 'inhaler'
  | 'cream'
  | 'drops'
  | 'injection'
  | 'sachet';

export interface MedicineEntry {
  id: string;
  inn: string;
  aliases: string[];
  brandExamples: string[];
  atcCode: string;
  purpose: LocalizedText;
  howToTake: LocalizedText;
  avoid: LocalizedText;
  sideEffects: LocalizedText;
  seeDoctorIf: LocalizedText;
  instructionIcons?: InstructionPictogramId[];
  forms?: DosageFormId[];
  visualsReviewed?: boolean;
  translationReviewed: TranslationReviewMap;
  sources: string[];
  verified: boolean;
}

export type InteractionSeverity = 'red' | 'yellow';

export interface InteractionRule {
  id: string;
  a: string;
  b: string;
  severity: InteractionSeverity;
  message: LocalizedText;
  sources: string[];
  sourceStatus: 'needs-verification' | 'verified';
}

export interface InteractionCheckResult {
  a: string;
  b: string;
  severity: InteractionSeverity;
  message: LocalizedText;
  sourceStatus: 'needs-verification' | 'verified';
}

export type ExpiryStatus = 'expired' | 'expiring-soon' | 'ok' | 'unknown';

export interface ParsedExpiry {
  raw: string | null;
  iso: string | null;
  status: ExpiryStatus;
}

export type LabelLegibility = 'clear' | 'partial' | 'unreadable';

export interface ExtractedIngredient {
  name: string;
  strength: string | null;
}

export interface ExtractedLabel {
  brandName: string | null;
  ingredients: ExtractedIngredient[];
  strengthRaw: string | null;
  expiryRaw: string | null;
  detectedLanguage: string | null;
  legibility: LabelLegibility;
}

export type MatchSource = 'inn' | 'alias' | 'brand' | 'none';

export interface IngredientMatchResult {
  inputName: string;
  normalized: string;
  strength: string | null;
  matched: boolean;
  medicineId: string | null;
  inn: string | null;
  confidence: number;
  matchedBy: MatchSource;
}

export type ScanMatchStatus =
  | 'matched'
  | 'partial-combo'
  | 'unknown'
  | 'unreadable';

export interface ScanApiResponse {
  extracted: ExtractedLabel;
  status: ScanMatchStatus;
  matches: IngredientMatchResult[];
  entry: MedicineEntry | null;
  expiry: ParsedExpiry;
}

export type ApiErrorCode =
  | 'FORBIDDEN_ORIGIN'
  | 'RATE_LIMITED'
  | 'PAYLOAD_TOO_LARGE'
  | 'INVALID_JSON'
  | 'INVALID_INPUT'
  | 'INVALID_MIME_TYPE'
  | 'INVALID_BASE64'
  | 'IMAGE_TOO_LARGE'
  | 'INVALID_IMAGE_DATA'
  | 'QUERY_TOO_SHORT'
  | 'QUERY_TOO_LONG'
  | 'TOO_MANY_IDS'
  | 'UNKNOWN_MEDICINE_ID'
  | 'NOT_FOUND'
  | 'UPSTREAM_ERROR'
  | 'TIMEOUT'
  | 'UNREADABLE'
  | 'CHAT_DISABLED';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
  };
}

export type ScheduleSlot = 'morning' | 'afternoon' | 'night';

export interface SavedMedicine {
  savedId: string;
  medicineId: string;
  inn: string;
  brandLabel: string | null;
  strength: string | null;
  expiryRaw: string | null;
  expiryISO: string | null;
  slots: ScheduleSlot[];
  takenDates: Record<string, ScheduleSlot[]>;
  addedAt: string;
}

export type AppTab =
  | 'scan'
  | 'medicines'
  | 'schedule'
  | 'ask'
  | 'about';

export type ChatIntent =
  | 'medicine_topic'
  | 'interaction'
  | 'identify_medicine'
  | 'emergency'
  | 'out_of_scope'
  | 'greeting';

export type ChatTopic =
  | 'overview'
  | 'purpose'
  | 'howToTake'
  | 'avoid'
  | 'sideEffects'
  | 'seeDoctorIf';

export type ChatUrgentCategory =
  | 'none'
  | 'overdose_or_poisoning'
  | 'severe_reaction'
  | 'self_harm'
  | 'other_urgent';

export type ChatOutOfScopeReason =
  | 'none'
  | 'personal_dose'
  | 'child_or_infant'
  | 'pregnancy_or_breastfeeding'
  | 'organ_disease'
  | 'diagnosis_or_symptoms'
  | 'safe_for_me'
  | 'purchase_or_brand_comparison'
  | 'other';

export type ChatResponseKind =
  | 'topic'
  | 'interaction'
  | 'identify'
  | 'emergency'
  | 'refusal'
  | 'unknown_medicine'
  | 'greeting';

export type ChatSuggestionId =
  | 'side_effects'
  | 'how_to_take'
  | 'what_to_avoid'
  | 'see_doctor_if'
  | 'manual_search'
  | 'example_paracetamol'
  | 'example_ibuprofen_avoid'
  | 'example_interaction';

export interface ChatBlock {
  medicineId: string | null;
  medicineName?: string;
  atcCode?: string;
  topic: string;
  text: string;
  i18nKey?: string;
  severity?: 'red' | 'yellow' | 'danger' | 'caution' | 'info';
  translationReviewed: boolean;
  englishText?: string;
}

export interface ChatApiRequest {
  message: string;
  language: SupportedLanguage;
  contextMedicineId?: string;
}

export interface ChatApiResponse {
  kind: ChatResponseKind;
  blocks: ChatBlock[];
  notices: string[];
  suggestions: ChatSuggestionId[];
}

export interface HealthApiResponse {
  ok: boolean;
  chatEnabled: boolean;
}

export interface MultiExtractResult {
  items: ExtractedLabel[];
  packagesVisible: number;
}

export interface MultiScanItemResult {
  index: number;
  extracted: ExtractedLabel;
  status: ScanMatchStatus;
  matches: IngredientMatchResult[];
  entry: MedicineEntry | null;
  expiry: ParsedExpiry;
}

export interface MultiScanDuplicateAlert {
  type: 'same-medicine' | 'same-atc-subgroup';
  atcSubgroup?: string;
  medicineIds: string[];
  inns: string[];
  indices: number[];
}

export interface MultiScanApiResponse {
  items: MultiScanItemResult[];
  interactions: InteractionCheckResult[];
  duplicates: MultiScanDuplicateAlert[];
  unchecked: number;
  packagesVisible: number;
}
