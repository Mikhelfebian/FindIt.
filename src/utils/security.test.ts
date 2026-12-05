import { describe, expect, it } from 'vitest';
import { sanitizeImageSrc, validateImageFile } from './security';

const pngMagic = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const jpegMagic = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);

describe('security - validasi gambar', () => {
  it('menerima PNG dengan magic bytes valid', async () => {
    const file = new File([pngMagic], 'foto.png', { type: 'image/png' });
    await expect(validateImageFile(file, 3)).resolves.toEqual({ ok: true });
  });

  it('menerima JPEG dengan magic bytes valid', async () => {
    const file = new File([jpegMagic], 'foto.jpg', { type: 'image/jpeg' });
    await expect(validateImageFile(file, 3)).resolves.toEqual({ ok: true });
  });

  it('menolak ekstensi berbahaya meskipun MIME gambar', async () => {
    const file = new File([pngMagic], 'payload.svg', { type: 'image/png' });
    const result = await validateImageFile(file, 3);
    expect(result.ok).toBe(false);
  });

  it('menolak file yang isinya tidak cocok dengan ekstensi', async () => {
    const file = new File([new Uint8Array(16)], 'foto.png', { type: 'image/png' });
    const result = await validateImageFile(file, 3);
    expect(result).toEqual({
      ok: false,
      error: 'Isi file tidak cocok dengan format gambar JPG, PNG, atau WEBP yang valid.',
    });
  });

  it('menolak file kosong dan file melebihi batas', async () => {
    const empty = new File([], 'kosong.png', { type: 'image/png' });
    expect((await validateImageFile(empty, 3)).ok).toBe(false);

    const oversized = new File([new Uint8Array(3 * 1024 * 1024 + 1)], 'besar.png', {
      type: 'image/png',
    });
    expect(await validateImageFile(oversized, 3)).toEqual({
      ok: false,
      error: 'Ukuran file melebihi batas maksimal 3 MB.',
    });
  });
});

describe('security - sanitize sumber gambar', () => {
  it('mengizinkan data URL gambar aman dan URL https', () => {
    expect(sanitizeImageSrc('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
    expect(sanitizeImageSrc('https://example.com/foto.jpg')).toBe('https://example.com/foto.jpg');
    expect(sanitizeImageSrc('/images/foto.png')).toBe('/images/foto.png');
  });

  it('menolak skema berbahaya dan data URL non-gambar', () => {
    expect(sanitizeImageSrc(undefined)).toBeUndefined();
    expect(sanitizeImageSrc('   ')).toBeUndefined();
    expect(sanitizeImageSrc('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeImageSrc('data:image/svg+xml;base64,AAAA')).toBeUndefined();
    expect(sanitizeImageSrc('data:text/html;base64,AAAA')).toBeUndefined();
    expect(sanitizeImageSrc('http://example.com/foto.jpg')).toBeUndefined();
    expect(sanitizeImageSrc('//example.com/foto.jpg')).toBeUndefined();
  });
});
