import { safeStorage } from 'electron';

export const encryptSecret = (secret: string): string => {
  try {
    const insecure =
      process.platform === 'linux' && safeStorage.getSelectedStorageBackend?.() === 'basic_text';
    if (!insecure && safeStorage.isEncryptionAvailable()) {
      return safeStorage.encryptString(secret).toString('base64');
    }
  } catch {
    // Storage errors can contain input. Never pass them to the renderer or logger.
  }
  throw new Error('SECURE_STORAGE_UNAVAILABLE');
};
