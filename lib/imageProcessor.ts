export const CLIENT_ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const CLIENT_MAX_SOURCE_FILE_BYTES = 25 * 1024 * 1024;
export const CLIENT_MAX_FILE_BYTES = 3 * 1024 * 1024;
const MAX_DIMENSION_PX = 1600;
const LOW_DATA_MAX_DIMENSION_PX = 1200;
const JPEG_QUALITY = 0.8;
const LOW_DATA_JPEG_QUALITY = 0.7;

export interface ImageCompressOptions {
  lowData?: boolean;
}

export type ClientImageErrorCode =
  | 'INVALID_MIME_TYPE'
  | 'IMAGE_TOO_LARGE'
  | 'INVALID_IMAGE_DATA';

export class ClientImageError extends Error {
  public readonly code: ClientImageErrorCode;

  constructor(code: ClientImageErrorCode) {
    super(code);
    this.name = 'ClientImageError';
    this.code = code;
  }
}

export function validateImageFile(file: File): void {
  if (!CLIENT_ALLOWED_MIME_TYPES.has(file.type)) {
    throw new ClientImageError('INVALID_MIME_TYPE');
  }
  if (file.size <= 0) {
    throw new ClientImageError('INVALID_IMAGE_DATA');
  }
  if (file.size > CLIENT_MAX_SOURCE_FILE_BYTES) {
    throw new ClientImageError('IMAGE_TOO_LARGE');
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ClientImageError('INVALID_IMAGE_DATA'));
    img.src = src;
  });
}

function encodeCanvasToJpegBase64(
  canvas: HTMLCanvasElement,
  quality: number
): string {
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) {
    throw new ClientImageError('INVALID_IMAGE_DATA');
  }
  const base64 = dataUrl.slice(commaIdx + 1);
  if (!base64) {
    throw new ClientImageError('INVALID_IMAGE_DATA');
  }
  return base64;
}

export async function compressImageFileToJpeg(
  file: File,
  options: ImageCompressOptions = {}
): Promise<{
  imageBase64: string;
  mimeType: 'image/jpeg';
}> {
  validateImageFile(file);

  const maxDim = options.lowData
    ? LOW_DATA_MAX_DIMENSION_PX
    : MAX_DIMENSION_PX;
  const quality = options.lowData ? LOW_DATA_JPEG_QUALITY : JPEG_QUALITY;

  const objectUrl = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');

  try {
    const img = await loadImageElement(objectUrl);
    const sourceWidth = img.naturalWidth || img.width;
    const sourceHeight = img.naturalHeight || img.height;

    if (!sourceWidth || !sourceHeight) {
      throw new ClientImageError('INVALID_IMAGE_DATA');
    }

    const longestSide = Math.max(sourceWidth, sourceHeight);
    const scale = longestSide > maxDim ? maxDim / longestSide : 1;

    const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new ClientImageError('INVALID_IMAGE_DATA');
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    const imageBase64 = encodeCanvasToJpegBase64(canvas, quality);

    const estimatedBytes = Math.floor((imageBase64.length * 3) / 4);
    if (estimatedBytes > CLIENT_MAX_FILE_BYTES) {
      throw new ClientImageError('IMAGE_TOO_LARGE');
    }

    return {
      imageBase64,
      mimeType: 'image/jpeg',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function captureVideoFrameToJpeg(
  video: HTMLVideoElement,
  options: ImageCompressOptions = {}
): {
  imageBase64: string;
  mimeType: 'image/jpeg';
} {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;

  if (!sourceWidth || !sourceHeight) {
    throw new ClientImageError('INVALID_IMAGE_DATA');
  }

  const maxDim = options.lowData
    ? LOW_DATA_MAX_DIMENSION_PX
    : MAX_DIMENSION_PX;
  const quality = options.lowData ? LOW_DATA_JPEG_QUALITY : JPEG_QUALITY;

  const longestSide = Math.max(sourceWidth, sourceHeight);
  const scale = longestSide > maxDim ? maxDim / longestSide : 1;

  const canvas = document.createElement('canvas');
  try {
    canvas.width = Math.max(1, Math.round(sourceWidth * scale));
    canvas.height = Math.max(1, Math.round(sourceHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new ClientImageError('INVALID_IMAGE_DATA');
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageBase64 = encodeCanvasToJpegBase64(canvas, quality);
    return {
      imageBase64,
      mimeType: 'image/jpeg',
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
