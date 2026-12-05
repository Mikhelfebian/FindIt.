import { requireSupabase } from '../lib/supabase';

const BUCKET = 'findit-evidence';
const SIGNED_URL_TTL_SECONDS = 60 * 60;

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export interface UploadedPhoto {
  path: string;
  url?: string;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
  if (!match) {
    throw new Error('Format foto tidak valid.');
  }

  const mime = match[1] || 'image/jpeg';
  const isBase64 = Boolean(match[2]);
  const payload = match[3] ?? '';
  const binary = isBase64
    ? atob(payload)
    : decodeURIComponent(payload);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mime });
}

export function isDataUrl(value: string | undefined | null): value is string {
  return typeof value === 'string' && value.startsWith('data:');
}

export async function uploadEvidencePhoto(
  userId: string,
  dataUrl: string,
  prefix: string
): Promise<UploadedPhoto> {
  const blob = dataUrlToBlob(dataUrl);
  const mime = blob.type || 'image/jpeg';
  const extension = MIME_EXTENSIONS[mime];

  if (!extension) {
    throw new Error('Format foto harus JPG, PNG, atau WEBP.');
  }

  const path = `${userId}/${prefix}-${crypto.randomUUID()}.${extension}`;
  const client = requireSupabase();
  const { error } = await client.storage.from(BUCKET).upload(path, blob, {
    contentType: mime,
    upsert: false,
  });

  if (error) {
    throw new Error('Gagal mengunggah foto. Silakan coba lagi.');
  }

  const url = await createSignedEvidenceUrl(path);
  return { path, url };
}

export async function createSignedEvidenceUrl(path: string): Promise<string | undefined> {
  const client = requireSupabase();
  const { data, error } = await client.storage
    .from(BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

  if (error) return undefined;
  return data.signedUrl;
}

export async function createSignedEvidenceUrls(
  paths: string[]
): Promise<Record<string, string | undefined>> {
  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
  const result: Record<string, string | undefined> = {};
  if (uniquePaths.length === 0) return result;

  const client = requireSupabase();
  const { data, error } = await client.storage
    .from(BUCKET)
    .createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);

  if (error || !data) {
    uniquePaths.forEach((path) => {
      result[path] = undefined;
    });
    return result;
  }

  data.forEach((entry) => {
    if (entry.path) {
      result[entry.path] = entry.signedUrl ?? undefined;
    }
  });

  uniquePaths.forEach((path) => {
    if (!(path in result)) result[path] = undefined;
  });

  return result;
}

export async function uploadEvidenceIfNeeded(
  userId: string,
  source: string | undefined | null,
  prefix: string
): Promise<UploadedPhoto | null> {
  if (!isDataUrl(source)) return null;
  return uploadEvidencePhoto(userId, source, prefix);
}
