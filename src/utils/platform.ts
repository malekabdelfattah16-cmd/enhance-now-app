import { Capacitor } from '@capacitor/core';

export type AppPlatform = 'android' | 'ios' | 'windows' | 'desktop';

export function detectAppPlatform(): AppPlatform {
  const capPlatform = Capacitor.getPlatform();
  if (capPlatform === 'android') return 'android';
  if (capPlatform === 'ios') return 'ios';

  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent.toLowerCase();
    if (/android/.test(ua)) return 'android';
    if (/iphone|ipad|ipod/.test(ua) || (/macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
      return 'ios';
    }
    if (/windows/.test(ua)) return 'windows';
  }
  return 'desktop';
}

export function getPlatformLabel(platform: AppPlatform): string {
  switch (platform) {
    case 'android':
      return 'Android';
    case 'ios':
      return 'iOS';
    case 'windows':
      return 'Windows';
    default:
      return 'System';
  }
}

export function isMobilePlatform(platform: AppPlatform): boolean {
  return platform === 'android' || platform === 'ios';
}
