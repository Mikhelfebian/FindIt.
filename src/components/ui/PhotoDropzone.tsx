import React, { useEffect, useRef, useState } from 'react';
import { ALLOWED_PHOTO_FORMATS_LABEL, MAX_PHOTO_SIZE_MB } from '../../utils/constants';
import { compressImageFile, estimateDataUrlBytes } from '../../utils/image';
import { sanitizeImageSrc, validateImageFile } from '../../utils/security';
import { IconUploadCloud, IconX } from './Icons';

interface PhotoDropzoneProps {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  label?: string;
  helperBadge?: string;
  maxMb?: number;
}

export const PhotoDropzone: React.FC<PhotoDropzoneProps> = ({
  value,
  onChange,
  label = 'Klik untuk memilih foto atau tarik file ke sini',
  helperBadge = `MAKS. ${MAX_PHOTO_SIZE_MB}MB (${ALLOWED_PHOTO_FORMATS_LABEL})`,
  maxMb = MAX_PHOTO_SIZE_MB,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const objectUrlRef = useRef<string | null>(null);
  const safePreviewSrc = sanitizeImageSrc(value);
  const storedKb = safePreviewSrc
    ? Math.max(1, Math.round(estimateDataUrlBytes(safePreviewSrc) / 1024))
    : 0;

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const revokePreviousBlob = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    setIsValidating(true);

    const check = await validateImageFile(file, maxMb);
    if (!check.ok) {
      setIsValidating(false);
      setError(check.error);
      return;
    }

    try {
      const compressed = await compressImageFile(file);
      const sanitized = sanitizeImageSrc(compressed.dataUrl);
      if (!sanitized) {
        setError('File gambar gagal diproses secara aman.');
        return;
      }
      revokePreviousBlob();
      onChange(sanitized);
    } catch {
      setError('Foto gagal dikompres. Coba gunakan file JPG, PNG, atau WEBP lain.');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="space-y-2">
      {safePreviewSrc ? (
        <div className="relative rounded-xl border-2 border-neo shadow-neo-1 bg-surface-muted p-4 flex items-center gap-4">
          <img
            src={safePreviewSrc}
            alt="Pratinjau foto"
            className="w-24 h-20 object-cover rounded-lg border-2 border-neo shrink-0 bg-white"
          />
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-zinc-900">Foto siap dilampirkan</div>
            <div className="text-xs text-zinc-600 mt-0.5">
              Dikompres otomatis ± {storedKb} KB. Foto dirahasiakan dari halaman publik.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              revokePreviousBlob();
              onChange(undefined);
            }}
            className="w-9 h-9 rounded-lg bg-white hover:bg-rose-50 text-zinc-900 hover:text-rose-700 border-2 border-neo shadow-neo-1 flex items-center justify-center shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
            title="Hapus foto"
            aria-label="Hapus foto"
          >
            <IconX size={16} />
          </button>
        </div>
      ) : (
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className="flex flex-col items-center justify-center gap-2 bg-surface-muted border-2 border-dashed border-neo rounded-xl p-6 text-center cursor-pointer hover:bg-orange-50/70 transition-colors duration-150"
        >
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            disabled={isValidating}
            className="hidden"
            onChange={(e) => {
              const picked = e.target.files?.[0];
              e.target.value = '';
              void handleFile(picked);
            }}
          />
          <div className="w-10 h-10 rounded-full bg-orange-50 border-2 border-neo shadow-neo-1 flex items-center justify-center text-orange-600">
            <IconUploadCloud size={18} />
          </div>
          <span className="text-sm font-semibold text-zinc-900">
            {isValidating ? 'Mengompres & memvalidasi foto...' : label}
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border-2 border-neo shadow-neo-1 text-xs font-bold text-zinc-900">
            {helperBadge}
          </span>
        </label>
      )}
      {error && (
        <p className="text-xs font-semibold text-rose-700 bg-rose-50 border-2 border-neo shadow-neo-1 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
};
