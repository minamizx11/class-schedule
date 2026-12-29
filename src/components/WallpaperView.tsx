"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import {
  Clock,
  Download,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  Share2,
  Smartphone,
  X,
} from "lucide-react";
import {
  WALLPAPER_DIMENSIONS,
  WALLPAPER_THEMES,
  WallpaperCanvas,
  type WallpaperAspectRatio,
  type WallpaperLayout,
} from "@/components/WallpaperCanvas";
import { useWallpaperSettings } from "@/hooks/useWallpaperSettings";
import {
  EXPORT_TARGETS,
  downloadDataUrl,
  isInAppBrowser,
  renderWallpaperPng,
  shareWallpaperFile,
  supportsFileShare,
  type ExportedWallpaper,
} from "@/lib/exportWallpaper";
import type { Subject, WallpaperTheme } from "@/types/schedule";

const THEME_KEYS: WallpaperTheme[] = ["light", "dark", "pastel", "minimal"];

type WallpaperViewProps = {
  subjects: Subject[];
  isHydrated: boolean;
  onShowToast: (message: string) => void;
};

type ToggleRowProps = {
  label: string;
  description?: string;
  checked: boolean;
  onToggle: () => void;
};

function ToggleRow({ label, description, checked, onToggle }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-800">{label}</p>
        {description && (
          <p className="text-[11px] text-slate-500">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
          checked ? "bg-indigo-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

function subscribeNoop(): () => void {
  return () => {};
}

export function WallpaperView({
  subjects,
  isHydrated,
  onShowToast,
}: WallpaperViewProps) {
  const { settings, updateSettings } = useWallpaperSettings();
  const [showMockClock, setShowMockClock] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedModal, setExportedModal] = useState<ExportedWallpaper | null>(
    null
  );

  // Ref แยกไว้จับภาพจากโหนดขนาดเต็ม (Off-screen) ที่ไม่มี CSS transform scale และไม่มีนาฬิกาจำลอง
  const exportRef = useRef<HTMLDivElement | null>(null);

  const canShareFiles = useSyncExternalStore(
    subscribeNoop,
    supportsFileShare,
    () => false
  );

  const dims = WALLPAPER_DIMENSIONS[settings.aspectRatio];
  const exportTarget = EXPORT_TARGETS[settings.aspectRatio];
  const previewScale = settings.aspectRatio === "9:19.5" ? 0.68 : 0.74;
  const scaledWidth = Math.round(dims.width * previewScale);
  const scaledHeight = Math.round(dims.height * previewScale);

  const isDarkTheme = settings.theme === "dark";

  const handleDownloadClick = async () => {
    const node = exportRef.current;
    if (!node || isExporting) return;

    setIsExporting(true);
    try {
      const exported = await renderWallpaperPng(node, settings.aspectRatio);

      // In-app browser (LINE/IG/TikTok) มักบล็อก <a download> จึงเปิด Modal ให้แตะค้างบันทึกรูปได้ทันที
      if (isInAppBrowser()) {
        setExportedModal(exported);
        onShowToast("แตะค้างที่รูปภาพเพื่อบันทึกลงเครื่อง");
      } else {
        downloadDataUrl(exported.dataUrl, exported.filename);
        setExportedModal(exported);
        onShowToast(
          `สร้างรูป Wallpaper ${exported.width}×${exported.height} สำเร็จแล้ว`
        );
      }
    } catch {
      onShowToast("ไม่สามารถสร้างรูปภาพได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareClick = async () => {
    const node = exportRef.current;
    if (!node || isExporting) return;

    setIsExporting(true);
    try {
      const exported = await renderWallpaperPng(node, settings.aspectRatio);
      try {
        const shared = await shareWallpaperFile(
          exported.file,
          settings.title.trim() || "ตารางเรียน Wallpaper"
        );
        if (!shared) {
          setExportedModal(exported);
          onShowToast("แตะค้างที่รูปภาพเพื่อบันทึกลงเครื่อง");
        }
      } catch (err) {
        // ผู้ใช้กดยกเลิกหน้าต่างแชร์ ไม่ต้องขึ้น error
        const isAbort =
          err instanceof DOMException && err.name === "AbortError";
        if (!isAbort) {
          setExportedModal(exported);
          onShowToast("เปิดพรีวิวรูปให้แล้ว แตะค้างที่รูปเพื่อบันทึกได้เลย");
        }
      }
    } catch {
      onShowToast("ไม่สามารถสร้างรูปภาพได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsExporting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4">
        <div className="h-[520px] animate-pulse rounded-3xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <section aria-label="ออกแบบ Wallpaper ตารางเรียน" className="space-y-4">
      {/* Off-screen Full-Size Capture Container (ห้ามใช้ display: none เพื่อให้ html-to-image อ่านขนาดได้จริง) */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-9999px",
          top: 0,
          pointerEvents: "none",
          opacity: 1,
          zIndex: -1,
        }}
      >
        <WallpaperCanvas
          ref={exportRef}
          subjects={subjects}
          settings={settings}
        />
      </div>

      {/* Live Preview Card */}
      <div className="rounded-2xl bg-white p-4 shadow-[0_4px_20px_-4px_rgba(79,70,229,0.08)] ring-1 ring-indigo-950/[0.04] sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Smartphone className="h-4 w-4 text-indigo-500" />
            <span>
              พรีวิว ({settings.aspectRatio} · {exportTarget.width}×
              {exportTarget.height}px)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowMockClock((prev) => !prev)}
            aria-pressed={showMockClock}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
              showMockClock
                ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200"
                : "bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100"
            }`}
          >
            <Clock className="h-3 w-3" />
            ดูตัวอย่างพร้อมนาฬิกาจำลอง
          </button>
        </div>

        {/* Simulated Phone Bezel */}
        <div className="flex justify-center py-2">
          <div className="rounded-[2.4rem] border-[6px] border-slate-900 bg-slate-900 p-1.5 shadow-xl shadow-slate-900/15">
            <div
              className="relative overflow-hidden rounded-[2rem] bg-slate-100"
              style={{
                width: `${scaledWidth}px`,
                height: `${scaledHeight}px`,
              }}
            >
              <div
                style={{
                  width: `${dims.width}px`,
                  height: `${dims.height}px`,
                  transform: `scale(${previewScale})`,
                  transformOrigin: "top left",
                }}
              >
                <WallpaperCanvas subjects={subjects} settings={settings} />
              </div>

              {/* Notch / Dynamic Island (Preview only) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-2 h-4 w-16 -translate-x-1/2 rounded-full bg-slate-900"
              />

              {/* Mock Lock Screen Clock Overlay (อยู่นอก WallpaperCanvas) */}
              {showMockClock && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-9 flex flex-col items-center select-none ${
                    isDarkTheme ? "text-white" : "text-slate-900"
                  }`}
                >
                  <span className="text-[10px] font-medium opacity-80">
                    วันพุธที่ 30 ธันวาคม
                  </span>
                  <span className="mt-0.5 text-[42px] font-bold leading-none tracking-tight">
                    09:41
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Export Actions */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadClick}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                กำลังสร้างรูปภาพ...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                ดาวน์โหลด Wallpaper (PNG)
              </>
            )}
          </button>

          {canShareFiles && (
            <button
              type="button"
              disabled={isExporting}
              onClick={handleShareClick}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/60 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100/70 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Share2 className="h-4 w-4 text-indigo-600" />
              แชร์ / บันทึกเข้าคลังภาพ
            </button>
          )}
        </div>
      </div>

      {/* Customization Panel */}
      <div className="space-y-4 rounded-2xl bg-white p-4 shadow-[0_4px_20px_-4px_rgba(79,70,229,0.08)] ring-1 ring-indigo-950/[0.04] sm:p-5">
        <h2 className="text-sm font-bold text-slate-900">ปรับแต่ง Wallpaper</h2>

        {/* Themes */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-700">
            ธีมสี
          </span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {THEME_KEYS.map((themeKey) => {
              const theme = WALLPAPER_THEMES[themeKey];
              const selected = settings.theme === themeKey;
              return (
                <button
                  key={themeKey}
                  type="button"
                  onClick={() => updateSettings({ theme: themeKey })}
                  aria-pressed={selected}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition active:scale-95 ${
                    selected
                      ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                      : "border-slate-200 bg-white hover:bg-indigo-50/40"
                  }`}
                >
                  <div className="flex shrink-0 -space-x-1">
                    {theme.swatch.map((hex, index) => (
                      <span
                        key={`${themeKey}-${index}`}
                        className="h-4 w-4 rounded-full border border-slate-300/70"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-slate-800">
                    {theme.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Layout + Aspect Ratio */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700">
              เลย์เอาต์
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "list", label: "การ์ดรายวัน", icon: List },
                  { id: "grid", label: "ตารางกริด", icon: LayoutGrid },
                ] as {
                  id: WallpaperLayout;
                  label: string;
                  icon: typeof List;
                }[]
              ).map((item) => {
                const Icon = item.icon;
                const selected = settings.layout === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateSettings({ layout: item.id })}
                    aria-pressed={selected}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full border py-2.5 text-xs font-semibold transition active:scale-95 ${
                      selected
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-indigo-50/50"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-slate-700">
              สัดส่วนหน้าจอ
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "9:19.5", label: "9:19.5 (จอยาว)" },
                  { id: "9:16", label: "9:16 (มาตรฐาน)" },
                ] as { id: WallpaperAspectRatio; label: string }[]
              ).map((ratio) => {
                const selected = settings.aspectRatio === ratio.id;
                return (
                  <button
                    key={ratio.id}
                    type="button"
                    onClick={() => updateSettings({ aspectRatio: ratio.id })}
                    aria-pressed={selected}
                    className={`rounded-full border py-2.5 text-xs font-semibold transition active:scale-95 ${
                      selected
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-200"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-indigo-50/50"
                    }`}
                  >
                    {ratio.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Title */}
        <div>
          <label
            htmlFor="wallpaper-title"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            ชื่อหัวตาราง
          </label>
          <input
            id="wallpaper-title"
            type="text"
            value={settings.title}
            onChange={(e) => updateSettings({ title: e.target.value })}
            placeholder="เช่น ตารางเรียน เทอม 2/2569"
            maxLength={40}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
          />
        </div>

        {/* Switches */}
        <div className="divide-y divide-indigo-100/60 rounded-2xl bg-[#F5F6FB] px-3.5 py-1">
          <ToggleRow
            label="เว้นที่นาฬิกาด้านบน"
            description="ป้องกันตารางเรียนทับเวลากับหน้าจอล็อกมือถือ"
            checked={settings.safeAreaTop}
            onToggle={() =>
              updateSettings({ safeAreaTop: !settings.safeAreaTop })
            }
          />
          <ToggleRow
            label="แสดงห้องเรียน"
            checked={settings.showRoom}
            onToggle={() => updateSettings({ showRoom: !settings.showRoom })}
          />
          <ToggleRow
            label="แสดงชื่ออาจารย์"
            checked={settings.showInstructor}
            onToggle={() =>
              updateSettings({ showInstructor: !settings.showInstructor })
            }
          />
          <ToggleRow
            label="แสดงรหัสวิชา"
            checked={settings.showCode}
            onToggle={() => updateSettings({ showCode: !settings.showCode })}
          />
          <ToggleRow
            label="แสดงโควตาขาดคงเหลือ"
            description="จุดสีและตัวเลขโควตาเล็กๆ บนการ์ดวิชา"
            checked={settings.showQuotaBadge}
            onToggle={() =>
              updateSettings({ showQuotaBadge: !settings.showQuotaBadge })
            }
          />
          <ToggleRow
            label="ซ่อนวันที่ไม่มีเรียน"
            description="เหมาะสำหรับซ่อนวันเสาร์–อาทิตย์ให้ตารางดูกว้างขึ้น"
            checked={settings.hideEmptyDays}
            onToggle={() =>
              updateSettings({ hideEmptyDays: !settings.hideEmptyDays })
            }
          />
        </div>
      </div>

      {/* Fallback Preview Modal สำหรับ In-app Browser (LINE/IG/TikTok) */}
      {exportedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exported-wallpaper-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExportedModal(null);
          }}
        >
          <div className="flex max-h-[92vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-slate-600" />
                <h3
                  id="exported-wallpaper-title"
                  className="text-sm font-bold text-slate-900"
                >
                  รูป Wallpaper พร้อมใช้งาน
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setExportedModal(null)}
                aria-label="ปิดหน้าต่าง"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-1 flex-col items-center overflow-y-auto bg-slate-100 p-4">
              <p className="mb-2.5 rounded-full bg-slate-900/90 px-3 py-1 text-center text-[11px] font-medium text-white">
                แตะค้างที่รูปภาพเพื่อบันทึกลงเครื่อง
              </p>
              {/* data URL ไม่สามารถใช้ next/image ได้ */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={exportedModal.dataUrl}
                alt="พรีวิว Wallpaper ตารางเรียน"
                className="max-h-[58vh] w-auto rounded-xl border border-slate-200 bg-white shadow-md"
              />
              <p className="mt-2 text-[11px] text-slate-500">
                ขนาดภาพ {exportedModal.width}×{exportedModal.height} px (PNG)
              </p>
            </div>

            <div className="flex gap-2 border-t border-slate-100 bg-white p-3">
              <button
                type="button"
                onClick={() =>
                  downloadDataUrl(exportedModal.dataUrl, exportedModal.filename)
                }
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                ดาวน์โหลดอีกครั้ง
              </button>
              <button
                type="button"
                onClick={() => setExportedModal(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
