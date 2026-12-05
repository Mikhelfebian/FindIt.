export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

export const BLOCKED_FILE_EXTENSIONS = new Set([
  'svg',
  'svgz',
  'html',
  'htm',
  'xhtml',
  'js',
  'mjs',
  'cjs',
  'ts',
  'tsx',
  'jsx',
  'pdf',
  'exe',
  'bat',
  'cmd',
  'sh',
  'php',
  'xml',
]);

const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function hasValidMagicBytes(bytes: Uint8Array, ext: string): boolean {
  if (bytes.length < 12) return false;

  // JPEG: FF D8 FF
  if (ext === 'jpg' || ext === 'jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (ext === 'png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  // WEBP: "RIFF" .... "WEBP"
  if (ext === 'webp') {
    const isRiff =
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
    const isWebp =
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    return isRiff && isWebp;
  }

  return false;
}

export async function validateImageFile(
  file: File,
  maxMb = 3
): Promise<{ ok: true } | { ok: false; error: string }> {
  const fileName = file.name.trim();
  const ext = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() ?? '' : '';

  if (!ext || BLOCKED_FILE_EXTENSIONS.has(ext) || !ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: 'Format tidak diizinkan. Unggah hanya file gambar JPG, PNG, atau WEBP (SVG/HTML/PDF/EXE ditolak).',
    };
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      ok: false,
      error: 'Tipe MIME file harus image/jpeg, image/png, atau image/webp.',
    };
  }

  if (file.size <= 0) {
    return { ok: false, error: 'File gambar kosong atau tidak valid.' };
  }

  if (file.size > maxMb * 1024 * 1024) {
    return { ok: false, error: `Ukuran file melebihi batas maksimal ${maxMb} MB.` };
  }

  try {
    const buffer = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (!hasValidMagicBytes(bytes, ext)) {
      return {
        ok: false,
        error: 'Isi file tidak cocok dengan format gambar JPG, PNG, atau WEBP yang valid.',
      };
    }
  } catch {
    return { ok: false, error: 'Gagal memverifikasi isi file gambar.' };
  }

  return { ok: true };
}

export function sanitizeImageSrc(src?: string): string | undefined {
  if (!src) return undefined;
  const trimmed = src.trim();
  if (!trimmed) return undefined;

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) return trimmed;
  if (trimmed.startsWith('blob:')) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    return undefined;
  }

  return undefined;
}

