import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64Index = result.indexOf(',');
      resolve(base64Index >= 0 ? result.slice(base64Index + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode file for saving'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Cross-platform file download helper.
 * Uses native Android Filesystem + Share sheet inside Capacitor APK,
 * and standard Blob anchor download on Web / Windows Electron.
 */
export async function saveBlobFile(
  blob: Blob,
  filename: string,
  existingObjectUrl?: string
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const base64Data = await blobToBase64(blob);
    const safeName =
      filename
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
        .replace(/^\.+/, '')
        .trim() || `enhance_now_${Date.now()}.bin`;

    const writeResult = await Filesystem.writeFile({
      path: safeName,
      data: base64Data,
      directory: Directory.Cache,
    });

    try {
      await Share.share({
        title: safeName,
        files: [writeResult.uri],
        dialogTitle: 'Save or Share File',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (!msg.includes('cancel')) {
        throw err;
      }
    }
    return;
  }

  const tempUrl = !existingObjectUrl ? URL.createObjectURL(blob) : null;
  const link = document.createElement('a');
  link.download = filename;
  link.href = existingObjectUrl || tempUrl!;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (tempUrl) {
    window.setTimeout(() => {
      URL.revokeObjectURL(tempUrl);
    }, 15000);
  }
}
