import { toPng } from "html-to-image";
import {
  WALLPAPER_DIMENSIONS,
  type WallpaperAspectRatio,
} from "@/components/WallpaperCanvas";

export const EXPORT_TARGETS: Record<
  WallpaperAspectRatio,
  { width: number; height: number }
> = {
  "9:19.5": { width: 1080, height: 2340 },
  "9:16": { width: 1080, height: 1920 },
};

export type ExportedWallpaper = {
  dataUrl: string;
  blob: Blob;
  file: File;
  filename: string;
  width: number;
  height: number;
};

function isWebKitSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  const isIOS = /iP(ad|hone|od)/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS/i.test(ua);
  return isIOS || isSafari;
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Line\/|Instagram|FBAN|FBAV|TikTok|BytedanceWebview|MicroMessenger/i.test(
    navigator.userAgent
  );
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

export function buildWallpaperFilename(aspectRatio: WallpaperAspectRatio): string {
  const ratioTag = aspectRatio.replace(":", "x").replace(".", "-");
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  return `schedule-wallpaper-${ratioTag}-${stamp}.png`;
}

/**
 * แปลงโหนด WallpaperCanvas ขนาดเต็ม (ไม่ติด CSS transform scale)
 * เป็นภาพ PNG ความละเอียดสูง 1080×2340 (9:19.5) หรือ 1080×1920 (9:16)
 */
export async function renderWallpaperPng(
  node: HTMLElement,
  aspectRatio: WallpaperAspectRatio
): Promise<ExportedWallpaper> {
  // รอให้ฟอนต์ภาษาไทยโหลดเสร็จครบก่อนจับภาพ
  if (typeof document !== "undefined" && "fonts" in document) {
    await document.fonts.ready;
  }

  const logical = WALLPAPER_DIMENSIONS[aspectRatio];
  const target = EXPORT_TARGETS[aspectRatio];

  const options = {
    cacheBust: true,
    skipAutoScale: true,
    width: logical.width,
    height: logical.height,
    canvasWidth: target.width,
    canvasHeight: target.height,
    pixelRatio: 1,
    style: {
      transform: "none",
      margin: "0",
    },
  };

  // Warm-up call แก้บั๊ก WebKit / iOS Safari ที่ภาพรอบแรกอาจขาดฟอนต์หรือพื้นหลัง
  if (isWebKitSafari()) {
    try {
      await toPng(node, options);
    } catch {
      // ละเว้นหาก warm-up ล้มเหลว แล้วลองจับภาพจริงต่อ
    }
  }

  const dataUrl = await toPng(node, options);
  const blob = await dataUrlToBlob(dataUrl);
  const filename = buildWallpaperFilename(aspectRatio);
  const file = new File([blob], filename, { type: "image/png" });

  return {
    dataUrl,
    blob,
    file,
    filename,
    width: target.width,
    height: target.height,
  };
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function supportsFileShare(): boolean {
  if (typeof navigator === "undefined") return false;
  if (typeof navigator.share !== "function") return false;
  if (typeof navigator.canShare !== "function") return false;
  try {
    const testFile = new File([""], "test.png", { type: "image/png" });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export async function shareWallpaperFile(file: File, title: string): Promise<boolean> {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return false;
  }
  if (
    typeof navigator.canShare === "function" &&
    !navigator.canShare({ files: [file] })
  ) {
    return false;
  }
  await navigator.share({
    title,
    text: "ตารางเรียน Wallpaper ของฉัน",
    files: [file],
  });
  return true;
}
