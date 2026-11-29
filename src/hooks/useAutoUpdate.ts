import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';

export interface VersionManifest {
  version: string;
  buildId: string;
  builtAt: string;
  webUrl: string;
  windowsDownloadUrl?: string;
  androidDownloadUrl?: string;
  releaseTag?: string;
}

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'available'
  | 'applying'
  | 'offline'
  | 'error';

const AUTO_UPDATE_STORAGE_KEY = 'enhance_now_auto_update';
const RELOAD_GUARD_KEY = 'enhance_now_reloaded_build';
const REMOTE_WEB_URL = 'https://enhance-now.vercel.app';
const RELEASES_URL = 'https://github.com/malekabdelfattah16-cmd/enhance-now-app/releases';
const RELEASES_PATH = '/malekabdelfattah16-cmd/enhance-now-app/releases';
const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/malekabdelfattah16-cmd/enhance-now-app/releases/latest';
const CHECK_INTERVAL_MS = 15 * 60 * 1000;
const VISIBILITY_THROTTLE_MS = 5 * 60 * 1000;

export interface UseAutoUpdateOptions {
  hasUnsavedWork: boolean;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  html_url?: string;
  assets?: Array<{
    name?: string;
    browser_download_url?: string;
  }>;
}

function getAllowedReleaseUrl(value?: string): string | undefined {
  if (!value) return undefined;

  try {
    const url = new URL(value);
    if (
      url.origin === 'https://github.com' &&
      !url.username &&
      !url.password &&
      (url.pathname === RELEASES_PATH || url.pathname.startsWith(`${RELEASES_PATH}/`))
    ) {
      return url.toString();
    }
  } catch {
    // Ignore malformed URLs from remote metadata.
  }

  return undefined;
}

async function fetchPublicReleaseAssets(): Promise<{
  releaseTag?: string;
  windowsDownloadUrl?: string;
  androidDownloadUrl?: string;
}> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(GITHUB_LATEST_RELEASE_API, {
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return {};
    const data = (await res.json()) as GitHubReleaseResponse;
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const exeAsset = assets.find((a) => a.name?.toLowerCase().endsWith('.exe'));
    const apkAsset = assets.find((a) => a.name?.toLowerCase().endsWith('.apk'));
    const releasePage = getAllowedReleaseUrl(data.html_url) || RELEASES_URL;
    return {
      releaseTag: data.tag_name,
      windowsDownloadUrl: getAllowedReleaseUrl(exeAsset?.browser_download_url) || releasePage,
      androidDownloadUrl: getAllowedReleaseUrl(apkAsset?.browser_download_url) || releasePage,
    };
  } catch {
    // Private repo or offline: ignore gracefully
    return {};
  } finally {
    window.clearTimeout(timer);
  }
}

export function useAutoUpdate({ hasUnsavedWork }: UseAutoUpdateOptions) {
  const currentVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
  const currentBuildId = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev-local';
  const currentBuiltAt = typeof __BUILT_AT__ !== 'undefined' ? __BUILT_AT__ : '';

  const isWebRuntime =
    typeof window !== 'undefined' &&
    window.location.protocol.startsWith('http') &&
    !Capacitor.isNativePlatform();

  const [autoUpdateEnabled, setAutoUpdateEnabledState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_UPDATE_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>('idle');
  const [remoteInfo, setRemoteInfo] = useState<VersionManifest | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);
  const [dismissedBuildId, setDismissedBuildId] = useState<string | null>(null);
  const [autoReloadSeconds, setAutoReloadSeconds] = useState<number | null>(null);

  const checkingRef = useRef(false);
  const lastCheckTsRef = useRef(0);
  const applyingRef = useRef(false);

  const setAutoUpdateEnabled = useCallback((enabled: boolean) => {
    setAutoUpdateEnabledState(enabled);
    if (!enabled) {
      setAutoReloadSeconds(null);
    }
    try {
      localStorage.setItem(AUTO_UPDATE_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage failures
    }
  }, []);

  const applyWebUpdate = useCallback(async () => {
    if (!isWebRuntime || applyingRef.current) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setUpdateStatus('offline');
      setAutoReloadSeconds(null);
      return;
    }

    applyingRef.current = true;
    setUpdateStatus('applying');
    setAutoReloadSeconds(null);

    try {
      if (remoteInfo?.buildId) {
        sessionStorage.setItem(RELOAD_GUARD_KEY, remoteInfo.buildId);
      }
    } catch {
      // Ignore sessionStorage failures
    }

    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch {
      // Continue to reload
    }

    window.location.reload();
  }, [isWebRuntime, remoteInfo]);

  const checkForUpdates = useCallback(
    async (manual = false) => {
      if (checkingRef.current) return;

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (manual) setUpdateStatus('offline');
        return;
      }

      checkingRef.current = true;
      lastCheckTsRef.current = Date.now();
      if (manual) {
        setDismissedBuildId(null);
        setUpdateStatus('checking');
      }

      try {
        let swHasWaiting = false;
        if (isWebRuntime && 'serviceWorker' in navigator) {
          try {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
              await reg.update();
              swHasWaiting = Boolean(reg.waiting);
            }
          } catch {
            // Rely on version.json
          }
        }

        const endpoint = isWebRuntime
          ? `/version.json?t=${Date.now()}`
          : `${REMOTE_WEB_URL}/version.json?t=${Date.now()}`;

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 6000);

        let manifest: VersionManifest | null = null;
        try {
          const res = await fetch(endpoint, {
            cache: 'no-store',
            signal: controller.signal,
          });
          if (res.ok) {
            const parsed = (await res.json()) as Partial<VersionManifest>;
            if (parsed && typeof parsed.buildId === 'string' && typeof parsed.version === 'string') {
              manifest = {
                version: parsed.version,
                buildId: parsed.buildId,
                builtAt: typeof parsed.builtAt === 'string' ? parsed.builtAt : '',
                webUrl: REMOTE_WEB_URL,
                windowsDownloadUrl:
                  getAllowedReleaseUrl(parsed.windowsDownloadUrl),
                androidDownloadUrl:
                  getAllowedReleaseUrl(parsed.androidDownloadUrl),
              };
            }
          }
        } finally {
          window.clearTimeout(timeoutId);
        }

        // Check public GitHub releases for direct .exe / .apk installers when on native/desktop
        if (!isWebRuntime) {
          const releaseInfo = await fetchPublicReleaseAssets();
          if (manifest) {
            manifest = {
              ...manifest,
              releaseTag: releaseInfo.releaseTag || manifest.releaseTag,
              windowsDownloadUrl: releaseInfo.windowsDownloadUrl || manifest.windowsDownloadUrl,
              androidDownloadUrl: releaseInfo.androidDownloadUrl || manifest.androidDownloadUrl,
            };
          } else if (releaseInfo.releaseTag) {
            manifest = {
              version: releaseInfo.releaseTag.replace(/^v/i, ''),
              buildId: releaseInfo.releaseTag,
              builtAt: '',
              webUrl: REMOTE_WEB_URL,
              releaseTag: releaseInfo.releaseTag,
              windowsDownloadUrl: releaseInfo.windowsDownloadUrl,
              androidDownloadUrl: releaseInfo.androidDownloadUrl,
            };
          }
        }

        setLastCheckedAt(Date.now());

        if (currentBuildId === 'dev-local') {
          setUpdateStatus(manual ? 'up_to_date' : 'idle');
          return;
        }

        const remoteIsNewer = Boolean(
          manifest &&
            manifest.buildId !== 'dev-local' &&
            (isWebRuntime
              ? manifest.buildId !== currentBuildId
              : manifest.buildId > currentBuildId)
        );

        if (remoteIsNewer && manifest) {
          setRemoteInfo(manifest);
          setUpdateStatus('available');
          return;
        }

        if (swHasWaiting && isWebRuntime) {
          setRemoteInfo({
            version: currentVersion,
            buildId: 'sw-waiting',
            builtAt: new Date().toISOString(),
            webUrl: REMOTE_WEB_URL,
          });
          setUpdateStatus('available');
          return;
        }

        setRemoteInfo(null);
        setUpdateStatus(manual ? 'up_to_date' : 'idle');
      } catch {
        if (manual) {
          setUpdateStatus('error');
        }
      } finally {
        checkingRef.current = false;
      }
    },
    [currentBuildId, currentVersion, isWebRuntime]
  );

  useEffect(() => {
    if (!autoUpdateEnabled) return;

    const initialTimer = window.setTimeout(() => {
      void checkForUpdates(false);
    }, 2500);

    const intervalId = window.setInterval(() => {
      void checkForUpdates(false);
    }, CHECK_INTERVAL_MS);

    const handleOnline = () => {
      void checkForUpdates(false);
    };

    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastCheckTsRef.current > VISIBILITY_THROTTLE_MS
      ) {
        void checkForUpdates(false);
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [autoUpdateEnabled, checkForUpdates]);

  useEffect(() => {
    if (
      !isWebRuntime ||
      !autoUpdateEnabled ||
      updateStatus !== 'available' ||
      hasUnsavedWork ||
      !remoteInfo
    ) {
      setAutoReloadSeconds(null);
      return;
    }

    try {
      if (sessionStorage.getItem(RELOAD_GUARD_KEY) === remoteInfo.buildId) {
        return;
      }
    } catch {
      // Ignore storage error
    }

    let remaining = 3;
    setAutoReloadSeconds(remaining);

    const tick = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(tick);
        void applyWebUpdate();
      } else {
        setAutoReloadSeconds(remaining);
      }
    }, 1000);

    return () => {
      window.clearInterval(tick);
    };
  }, [applyWebUpdate, autoUpdateEnabled, hasUnsavedWork, isWebRuntime, remoteInfo, updateStatus]);

  const dismissBanner = useCallback(() => {
    setAutoReloadSeconds(null);
    if (remoteInfo?.buildId) {
      setDismissedBuildId(remoteInfo.buildId);
    } else {
      setDismissedBuildId('dismissed');
    }
  }, [remoteInfo]);

  const isBannerVisible =
    (updateStatus === 'available' || updateStatus === 'applying') &&
    Boolean(remoteInfo) &&
    dismissedBuildId !== remoteInfo?.buildId;

  return {
    currentVersion,
    currentBuildId,
    currentBuiltAt,
    isWebRuntime,
    autoUpdateEnabled,
    setAutoUpdateEnabled,
    updateStatus,
    remoteInfo,
    lastCheckedAt,
    autoReloadSeconds,
    isBannerVisible,
    checkForUpdates,
    applyWebUpdate,
    dismissBanner,
  };
}
