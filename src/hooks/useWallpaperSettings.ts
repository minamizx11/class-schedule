"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { WallpaperSettings } from "@/components/WallpaperCanvas";

const WALLPAPER_STORAGE_KEY = "thai-schedule-wallpaper:v1";

export const DEFAULT_WALLPAPER_SETTINGS: WallpaperSettings = {
  theme: "light",
  layout: "list",
  aspectRatio: "9:19.5",
  title: "ตารางเรียน เทอม 2/2569",
  safeAreaTop: true,
  showRoom: true,
  showInstructor: false,
  showCode: true,
  showQuotaBadge: true,
  hideEmptyDays: true,
};

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSettings: WallpaperSettings = DEFAULT_WALLPAPER_SETTINGS;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeSettings(next: WallpaperSettings): void {
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(WALLPAPER_STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedSettings = next;
  } catch {
    cachedSettings = next;
  }
  emitChange();
}

function getClientSnapshot(): WallpaperSettings {
  try {
    const raw = window.localStorage.getItem(WALLPAPER_STORAGE_KEY);
    if (raw === null) {
      return DEFAULT_WALLPAPER_SETTINGS;
    }
    if (raw !== cachedRaw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        cachedRaw = raw;
        cachedSettings = {
          ...DEFAULT_WALLPAPER_SETTINGS,
          ...(parsed as Partial<WallpaperSettings>),
        };
      } else {
        cachedRaw = raw;
        cachedSettings = DEFAULT_WALLPAPER_SETTINGS;
      }
    }
    return cachedSettings;
  } catch {
    return cachedSettings;
  }
}

function getServerSnapshot(): WallpaperSettings {
  return DEFAULT_WALLPAPER_SETTINGS;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === WALLPAPER_STORAGE_KEY || event.key === null) {
      cachedRaw = null;
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useWallpaperSettings() {
  const settings = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const updateSettings = useCallback((patch: Partial<WallpaperSettings>) => {
    const current = getClientSnapshot();
    writeSettings({ ...current, ...patch });
  }, []);

  return { settings, updateSettings };
}
