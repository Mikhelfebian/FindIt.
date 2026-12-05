import { DEFAULT_SYSTEM_SETTINGS } from '../data/defaults';
import type { SystemSettings } from '../types/findit';
import { HIDE_PUBLIC_SENSITIVE_DATA, MAX_PHOTO_SIZE_MB } from '../utils/constants';

export function sanitizeSystemSettings(next: SystemSettings): SystemSettings {
  return {
    systemName: next.systemName.trim() || DEFAULT_SYSTEM_SETTINGS.systemName,
    servicePostName: next.servicePostName.trim() || DEFAULT_SYSTEM_SETTINGS.servicePostName,
    operatingHours: next.operatingHours.trim() || DEFAULT_SYSTEM_SETTINGS.operatingHours,
    allowedFormats: next.allowedFormats.trim() || DEFAULT_SYSTEM_SETTINGS.allowedFormats,
    publicSecurityNotice:
      next.publicSecurityNotice.trim() || DEFAULT_SYSTEM_SETTINGS.publicSecurityNotice,
    maxPhotoSizeMb: MAX_PHOTO_SIZE_MB,
    hidePublicSensitiveData: HIDE_PUBLIC_SENSITIVE_DATA,
  };
}

export const adminService = {
  sanitizeSettings: sanitizeSystemSettings,
};
