export interface CompressedImage {
  dataUrl: string;
  bytes: number;
  width: number;
  height: number;
}

export interface CompressImageOptions {
  maxDimension?: number;
  quality?: number;
  skipBelowBytes?: number;
}

const DEFAULT_MAX_DIMENSION = 1280;
const DEFAULT_QUALITY = 0.82;
const DEFAULT_SKIP_BELOW_BYTES = 400 * 1024;

export function estimateDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  const base64 = dataUrl.slice(comma + 1);
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('File gambar gagal dibaca.'));
    };
    reader.onerror = () => reject(new Error('File gambar gagal dibaca.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Gambar tidak dapat diproses.'));
    image.src = src;
  });
}

function resolveOutputType(file: File): string {
  if (file.type === 'image/png') return 'image/png';
  if (file.type === 'image/jpeg') return 'image/jpeg';
  return 'image/webp';
}

export async function compressImageFile(
  file: File,
  options: CompressImageOptions = {}
): Promise<CompressedImage> {
  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_QUALITY;
  const skipBelowBytes = options.skipBelowBytes ?? DEFAULT_SKIP_BELOW_BYTES;

  const originalDataUrl = await readFileAsDataUrl(file);
  const originalBytes = estimateDataUrlBytes(originalDataUrl);

  try {
    const image = await loadImage(originalDataUrl);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error('Dimensi gambar tidak valid.');

    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    if (scale === 1 && originalBytes <= skipBelowBytes) {
      return { dataUrl: originalDataUrl, bytes: originalBytes, width, height };
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas tidak tersedia.');

    context.drawImage(image, 0, 0, targetWidth, targetHeight);
    const compressedDataUrl = canvas.toDataURL(resolveOutputType(file), quality);
    if (!compressedDataUrl.startsWith('data:image/')) {
      throw new Error('Hasil kompresi gambar tidak valid.');
    }

    const compressedBytes = estimateDataUrlBytes(compressedDataUrl);
    if (compressedBytes >= originalBytes) {
      return { dataUrl: originalDataUrl, bytes: originalBytes, width, height };
    }

    return {
      dataUrl: compressedDataUrl,
      bytes: compressedBytes,
      width: targetWidth,
      height: targetHeight,
    };
  } catch {
    return { dataUrl: originalDataUrl, bytes: originalBytes, width: 0, height: 0 };
  }
}
