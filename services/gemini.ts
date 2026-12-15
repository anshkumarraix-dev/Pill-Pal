import { ThinkingLevel, Type } from '@google/genai';
import {
  createGeminiClient,
  getGeminiModelCandidates,
  isFallbackEligibleGeminiError,
} from '../server/apiKeys.ts';
import {
  GEMINI_TIMEOUT_MS,
  MAX_MULTI_SCAN_ITEMS,
  type AllowedImageMimeType,
} from '../server/config.ts';
import type {
  ExtractedIngredient,
  ExtractedLabel,
  LabelLegibility,
  MultiExtractResult,
} from '../types/medicine.ts';

export type GeminiOcrErrorCode = 'UPSTREAM_ERROR' | 'TIMEOUT' | 'UNREADABLE';

export class GeminiOcrError extends Error {
  public readonly code: GeminiOcrErrorCode;

  constructor(code: GeminiOcrErrorCode) {
    super(code);
    this.name = 'GeminiOcrError';
    this.code = code;
  }
}

const OCR_SYSTEM_INSTRUCTION = [
  'You are a strict optical character transcription tool for medicine packaging labels.',
  'Transcribe ONLY the text physically printed on the label in any language or script, exactly as shown.',
  'Do NOT infer missing details, do NOT correct spelling, do NOT translate text, do NOT convert dose units (keep mg, mcg, ml, IU verbatim), and do NOT add any medical advice or explanations.',
  'Use null for any field that is not visibly printed on the label.',
  'Set legibility to "unreadable" if the image is too blurry, dark, cropped, or does not show a medicine label; "partial" if some label fields are obscured; "clear" if printed text is clearly readable.',
].join(' ');

const OCR_USER_PROMPT =
  'Read the printed medicine packaging label in this image and return the exact JSON schema. Transcribe printed text verbatim without translating, inferring, or adding medical information.';

const OCR_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    brandName: {
      type: Type.STRING,
      nullable: true,
      description: 'Printed brand or product name verbatim, or null if not visible.',
    },
    ingredients: {
      type: Type.ARRAY,
      description: 'List of visibly printed active ingredients with their verbatim strength.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: 'Printed active ingredient name verbatim.',
          },
          strength: {
            type: Type.STRING,
            nullable: true,
            description: 'Verbatim strength with unit (e.g. 500 mg, 50 mcg, 100 IU), or null if not visible.',
          },
        },
        required: ['name'],
      },
    },
    strengthRaw: {
      type: Type.STRING,
      nullable: true,
      description: 'Overall printed strength string verbatim without unit conversion, or null if not visible.',
    },
    expiryRaw: {
      type: Type.STRING,
      nullable: true,
      description: 'Printed expiry date text verbatim as shown on the package, or null if not visible.',
    },
    detectedLanguage: {
      type: Type.STRING,
      nullable: true,
      description: 'ISO 639-1 language code or script name of the printed label text, or null if unclear.',
    },
    legibility: {
      type: Type.STRING,
      enum: ['clear', 'partial', 'unreadable'],
      description: 'Readability of the printed medicine label.',
    },
  },
  required: ['ingredients', 'legibility'],
};

function sanitizeNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 200) : null;
}

function sanitizeLegibility(value: unknown): LabelLegibility {
  if (value === 'clear' || value === 'partial' || value === 'unreadable') {
    return value;
  }
  return 'unreadable';
}

function sanitizeExtractedPayload(raw: unknown): ExtractedLabel {
  if (!raw || typeof raw !== 'object') {
    throw new GeminiOcrError('UNREADABLE');
  }

  const record = raw as Record<string, unknown>;
  const ingredientsRaw = Array.isArray(record.ingredients)
    ? record.ingredients
    : [];

  const ingredients: ExtractedIngredient[] = [];
  for (const item of ingredientsRaw.slice(0, 10)) {
    if (!item || typeof item !== 'object') continue;
    const ing = item as Record<string, unknown>;
    const name = sanitizeNullableString(ing.name);
    if (!name) continue;
    ingredients.push({
      name,
      strength: sanitizeNullableString(ing.strength),
    });
  }

  return {
    brandName: sanitizeNullableString(record.brandName),
    ingredients,
    strengthRaw: sanitizeNullableString(record.strengthRaw),
    expiryRaw: sanitizeNullableString(record.expiryRaw),
    detectedLanguage: sanitizeNullableString(record.detectedLanguage),
    legibility: sanitizeLegibility(record.legibility),
  };
}

export async function extractMedicineLabelWithGemini(
  imageBase64: string,
  mimeType: AllowedImageMimeType
): Promise<ExtractedLabel> {
  const ai = createGeminiClient();
  if (!ai) {
    throw new GeminiOcrError('UPSTREAM_ERROR');
  }

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(new GeminiOcrError('TIMEOUT'));
    }, GEMINI_TIMEOUT_MS);
  });

  const modelCandidates = getGeminiModelCandidates('ocr');

  try {
    const runOcrWithFallback = async () => {
      let lastError: unknown = null;
      for (let i = 0; i < modelCandidates.length; i += 1) {
        const modelName = modelCandidates[i];
        const useThinkingLevel = /^gemini-4-/i.test(modelName);
        try {
          return await ai.models.generateContent({
            model: modelName,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: imageBase64,
                  },
                },
                { text: OCR_USER_PROMPT },
              ],
            },
            config: {
              systemInstruction: OCR_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: OCR_RESPONSE_SCHEMA,
              ...(useThinkingLevel
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          });
        } catch (err) {
          lastError = err;
          const hasNext = i < modelCandidates.length - 1;
          if (!hasNext || !isFallbackEligibleGeminiError(err)) {
            throw err;
          }
        }
      }
      throw lastError ?? new GeminiOcrError('UPSTREAM_ERROR');
    };

    const response = await Promise.race([runOcrWithFallback(), timeoutPromise]);

    const jsonText = response.text?.trim();
    if (!jsonText) {
      throw new GeminiOcrError('UNREADABLE');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new GeminiOcrError('UNREADABLE');
    }

    return sanitizeExtractedPayload(parsed);
  } catch (err) {
    if (err instanceof GeminiOcrError) {
      throw err;
    }
    throw new GeminiOcrError('UPSTREAM_ERROR');
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
  }
}

const MULTI_OCR_SYSTEM_INSTRUCTION = [
  'You are a strict optical character transcription tool for medicine packaging labels.',
  'There may be multiple separate medicine packages or blister strips in this photo.',
  'Transcribe each separate package or strip separately into items[] (at most 6 items).',
  'Never merge text from different packages, never infer one medicine from another package, use legibility "partial" when a package is partly hidden, and return fewer items rather than guessing.',
  'Do NOT infer missing details, do NOT translate text, do NOT convert dose units, and do NOT add any medical advice or explanations.',
].join(' ');

const MULTI_OCR_USER_PROMPT =
  'Read each visible medicine package or strip in this image separately and return the exact JSON schema with items[] (max 6) and packagesVisible.';

const MULTI_OCR_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    items: {
      type: Type.ARRAY,
      items: OCR_RESPONSE_SCHEMA,
      description: 'Up to 6 separately transcribed medicine packages or strips.',
    },
    packagesVisible: {
      type: Type.INTEGER,
      description: 'Approximate count of medicine packages or strips visible.',
    },
  },
  required: ['items', 'packagesVisible'],
};

export async function extractMultipleLabels(
  imageBase64: string,
  mimeType: AllowedImageMimeType
): Promise<MultiExtractResult> {
  const ai = createGeminiClient();
  if (!ai) {
    throw new GeminiOcrError('UPSTREAM_ERROR');
  }

  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(new GeminiOcrError('TIMEOUT'));
    }, GEMINI_TIMEOUT_MS);
  });

  const modelCandidates = getGeminiModelCandidates('ocr');

  try {
    const runOcrWithFallback = async () => {
      let lastError: unknown = null;
      for (let i = 0; i < modelCandidates.length; i += 1) {
        const modelName = modelCandidates[i];
        const useThinkingLevel = /^gemini-4-/i.test(modelName);
        try {
          return await ai.models.generateContent({
            model: modelName,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: imageBase64,
                  },
                },
                { text: MULTI_OCR_USER_PROMPT },
              ],
            },
            config: {
              systemInstruction: MULTI_OCR_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: MULTI_OCR_RESPONSE_SCHEMA,
              ...(useThinkingLevel
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          });
        } catch (err) {
          lastError = err;
          const hasNext = i < modelCandidates.length - 1;
          if (!hasNext || !isFallbackEligibleGeminiError(err)) {
            throw err;
          }
        }
      }
      throw lastError ?? new GeminiOcrError('UPSTREAM_ERROR');
    };

    const response = await Promise.race([runOcrWithFallback(), timeoutPromise]);
    const jsonText = response.text?.trim();
    if (!jsonText) {
      throw new GeminiOcrError('UNREADABLE');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new GeminiOcrError('UNREADABLE');
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new GeminiOcrError('UNREADABLE');
    }

    const record = parsed as Record<string, unknown>;
    const rawItems = Array.isArray(record.items) ? record.items : [];
    const items: ExtractedLabel[] = [];
    for (const rawItem of rawItems.slice(0, MAX_MULTI_SCAN_ITEMS)) {
      try {
        items.push(sanitizeExtractedPayload(rawItem));
      } catch {
        // Skip malformed individual item rather than failing the whole bag.
      }
    }

    const rawPackages = Number(record.packagesVisible);
    const packagesVisible =
      Number.isInteger(rawPackages) && rawPackages >= 0
        ? rawPackages
        : items.length;

    return {
      items,
      packagesVisible,
    };
  } catch (err) {
    if (err instanceof GeminiOcrError) {
      throw err;
    }
    throw new GeminiOcrError('UPSTREAM_ERROR');
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
  }
}
