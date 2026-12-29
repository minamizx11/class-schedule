"use client";

import { forwardRef, useMemo } from "react";
import { calculateAttendance } from "@/lib/attendance";
import {
  DAY_LABELS,
  type DayOfWeek,
  type QuotaStatus,
  type Subject,
  type WallpaperTheme,
} from "@/types/schedule";

export type WallpaperLayout = "list" | "grid";
export type WallpaperAspectRatio = "9:19.5" | "9:16";

export type WallpaperSettings = {
  theme: WallpaperTheme;
  layout: WallpaperLayout;
  aspectRatio: WallpaperAspectRatio;
  title: string;
  safeAreaTop: boolean;
  showRoom: boolean;
  showInstructor: boolean;
  showCode: boolean;
  showQuotaBadge: boolean;
  hideEmptyDays: boolean;
};

export const WALLPAPER_DIMENSIONS: Record<
  WallpaperAspectRatio,
  { width: number; height: number }
> = {
  "9:19.5": { width: 390, height: 845 },
  "9:16": { width: 360, height: 640 },
};

type ThemePalette = {
  label: string;
  background: string;
  titleColor: string;
  subtitleColor: string;
  dayHeaderColor: string;
  dayBadgeBg: string;
  dayBadgeText: string;
  cardBg: string;
  cardBorder: string;
  cardText: string;
  cardMuted: string;
  gridLine: string;
  timeText: string;
  divider: string;
  swatch: string[];
};

export const WALLPAPER_THEMES: Record<WallpaperTheme, ThemePalette> = {
  light: {
    label: "Light",
    background: "linear-gradient(180deg, #f8fafc 0%, #eef2f6 100%)",
    titleColor: "#0f172a",
    subtitleColor: "#64748b",
    dayHeaderColor: "#334155",
    dayBadgeBg: "#e2e8f0",
    dayBadgeText: "#1e293b",
    cardBg: "#ffffff",
    cardBorder: "#e2e8f0",
    cardText: "#0f172a",
    cardMuted: "#64748b",
    gridLine: "rgba(148, 163, 184, 0.25)",
    timeText: "#64748b",
    divider: "rgba(148, 163, 184, 0.25)",
    swatch: ["#f8fafc", "#ffffff", "#0f172a"],
  },
  dark: {
    label: "Dark",
    background: "linear-gradient(180deg, #0b1120 0%, #111827 100%)",
    titleColor: "#f8fafc",
    subtitleColor: "#94a3b8",
    dayHeaderColor: "#cbd5e1",
    dayBadgeBg: "rgba(148, 163, 184, 0.18)",
    dayBadgeText: "#e2e8f0",
    cardBg: "rgba(30, 41, 59, 0.88)",
    cardBorder: "rgba(148, 163, 184, 0.2)",
    cardText: "#f8fafc",
    cardMuted: "#94a3b8",
    gridLine: "rgba(148, 163, 184, 0.14)",
    timeText: "#94a3b8",
    divider: "rgba(148, 163, 184, 0.18)",
    swatch: ["#0b1120", "#1e293b", "#f8fafc"],
  },
  pastel: {
    label: "Pastel",
    background:
      "linear-gradient(160deg, #fdf2f8 0%, #eff6ff 50%, #f0fdf4 100%)",
    titleColor: "#312e81",
    subtitleColor: "#6366f1",
    dayHeaderColor: "#4338ca",
    dayBadgeBg: "rgba(255, 255, 255, 0.85)",
    dayBadgeText: "#4338ca",
    cardBg: "rgba(255, 255, 255, 0.88)",
    cardBorder: "rgba(199, 210, 254, 0.7)",
    cardText: "#1e1b4b",
    cardMuted: "#64748b",
    gridLine: "rgba(165, 180, 252, 0.3)",
    timeText: "#6366f1",
    divider: "rgba(199, 210, 254, 0.6)",
    swatch: ["#fdf2f8", "#eff6ff", "#4338ca"],
  },
  minimal: {
    label: "Minimal",
    background: "#ffffff",
    titleColor: "#111827",
    subtitleColor: "#6b7280",
    dayHeaderColor: "#111827",
    dayBadgeBg: "#111827",
    dayBadgeText: "#ffffff",
    cardBg: "#fafafa",
    cardBorder: "#e5e7eb",
    cardText: "#111827",
    cardMuted: "#6b7280",
    gridLine: "#f3f4f6",
    timeText: "#6b7280",
    divider: "#e5e7eb",
    swatch: ["#ffffff", "#fafafa", "#111827"],
  },
};

const DAY_ORDER: DayOfWeek[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const QUOTA_COLORS: Record<
  QuotaStatus,
  { dot: string; bgLight: string; textLight: string; bgDark: string; textDark: string }
> = {
  safe: {
    dot: "#10b981",
    bgLight: "#ecfdf5",
    textLight: "#047857",
    bgDark: "rgba(16, 185, 129, 0.18)",
    textDark: "#6ee7b7",
  },
  warning: {
    dot: "#f59e0b",
    bgLight: "#fffbeb",
    textLight: "#b45309",
    bgDark: "rgba(245, 158, 11, 0.2)",
    textDark: "#fcd34d",
  },
  danger: {
    dot: "#ef4444",
    bgLight: "#fef2f2",
    textLight: "#b91c1c",
    bgDark: "rgba(239, 68, 68, 0.22)",
    textDark: "#fca5a5",
  },
};

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 8 * 60;
  return h * 60 + m;
}

export type WallpaperCanvasProps = {
  subjects: Subject[];
  settings: WallpaperSettings;
};

export const WallpaperCanvas = forwardRef<HTMLDivElement, WallpaperCanvasProps>(
  function WallpaperCanvas({ subjects, settings }, ref) {
    const palette = WALLPAPER_THEMES[settings.theme];
    const dims = WALLPAPER_DIMENSIONS[settings.aspectRatio];
    const isDark = settings.theme === "dark";

    const groupedByDay = useMemo(() => {
      const map = new Map<DayOfWeek, Subject[]>();
      for (const day of DAY_ORDER) {
        map.set(day, []);
      }
      for (const subject of subjects) {
        const list = map.get(subject.dayOfWeek);
        if (list) list.push(subject);
      }
      for (const day of DAY_ORDER) {
        const list = map.get(day);
        if (list) {
          list.sort((a, b) => a.startTime.localeCompare(b.startTime));
        }
      }
      return map;
    }, [subjects]);

    const visibleDays = useMemo(() => {
      if (!settings.hideEmptyDays) return DAY_ORDER;
      const nonEmpty = DAY_ORDER.filter(
        (day) => (groupedByDay.get(day)?.length ?? 0) > 0
      );
      return nonEmpty.length > 0 ? nonEmpty : DAY_ORDER.slice(0, 5);
    }, [groupedByDay, settings.hideEmptyDays]);

    const gridBounds = useMemo(() => {
      let minHour = 8;
      let maxHour = 17;
      for (const subject of subjects) {
        const s = Math.floor(timeToMinutes(subject.startTime) / 60);
        const e = Math.ceil(timeToMinutes(subject.endTime) / 60);
        if (s < minHour) minHour = s;
        if (e > maxHour) maxHour = e;
      }
      minHour = Math.max(6, minHour);
      maxHour = Math.min(22, Math.max(minHour + 4, maxHour));
      const hours: number[] = [];
      for (let h = minHour; h <= maxHour; h += 1) {
        hours.push(h);
      }
      return { minHour, maxHour, totalMinutes: (maxHour - minHour) * 60, hours };
    }, [subjects]);

    const topPadding = settings.safeAreaTop
      ? settings.aspectRatio === "9:19.5"
        ? 188
        : 142
      : 32;

    const totalSubjectsCount = subjects.length;

    return (
      <div
        ref={ref}
        style={{
          width: `${dims.width}px`,
          height: `${dims.height}px`,
          background: palette.background,
          color: palette.cardText,
          paddingTop: `${topPadding}px`,
          paddingBottom: "28px",
          paddingLeft: "18px",
          paddingRight: "18px",
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
          overflow: "hidden",
          fontFamily: "var(--font-anuphan), system-ui, -apple-system, sans-serif",
          position: "relative",
        }}
      >
        {/* Header */}
        <div
          style={{
            marginBottom: settings.layout === "grid" ? "10px" : "12px",
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "8px",
            borderBottom: `1px solid ${palette.divider}`,
            paddingBottom: "8px",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                fontSize: "17px",
                lineHeight: 1.25,
                fontWeight: 700,
                color: palette.titleColor,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {settings.title.trim() || "ตารางเรียนของฉัน"}
            </h2>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "10px",
                fontWeight: 500,
                color: palette.subtitleColor,
              }}
            >
              {totalSubjectsCount} รายวิชา · เกณฑ์เข้าเรียน 80%
            </p>
          </div>
        </div>

        {/* Empty State */}
        {subjects.length === 0 ? (
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              color: palette.subtitleColor,
              fontSize: "12px",
              fontWeight: 500,
            }}
          >
            ยังไม่มีรายวิชาในตาราง
          </div>
        ) : settings.layout === "list" ? (
          /* LIST LAYOUT */
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: visibleDays.length >= 6 ? "7px" : "10px",
              overflow: "hidden",
            }}
          >
            {visibleDays.map((day) => {
              const daySubjects = groupedByDay.get(day) ?? [];
              return (
                <div
                  key={day}
                  style={{
                    display: "flex",
                    alignItems: "stretch",
                    gap: "8px",
                  }}
                >
                  {/* Day Label */}
                  <div
                    style={{
                      width: "34px",
                      flexShrink: 0,
                      borderRadius: "8px",
                      backgroundColor: palette.dayBadgeBg,
                      color: palette.dayBadgeText,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "11px",
                      fontWeight: 700,
                      minHeight: "34px",
                    }}
                  >
                    {DAY_LABELS[day].short}
                  </div>

                  {/* Day Cards */}
                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: "5px",
                    }}
                  >
                    {daySubjects.length === 0 ? (
                      <div
                        style={{
                          flex: 1,
                          minHeight: "34px",
                          display: "flex",
                          alignItems: "center",
                          paddingLeft: "10px",
                          borderRadius: "10px",
                          border: `1px dashed ${palette.cardBorder}`,
                          fontSize: "10px",
                          color: palette.cardMuted,
                        }}
                      >
                        ไม่มีเรียน
                      </div>
                    ) : (
                      daySubjects.map((subject) => {
                        const summary = calculateAttendance(subject);
                        const quotaTone = QUOTA_COLORS[summary.status];
                        return (
                          <div
                            key={subject.id}
                            style={{
                              position: "relative",
                              display: "flex",
                              alignItems: "stretch",
                              borderRadius: "10px",
                              backgroundColor: palette.cardBg,
                              border: `1px solid ${palette.cardBorder}`,
                              overflow: "hidden",
                            }}
                          >
                            {/* Left Color Accent */}
                            <div
                              style={{
                                width: "4px",
                                flexShrink: 0,
                                backgroundColor: subject.color,
                              }}
                            />
                            <div
                              style={{
                                flex: 1,
                                minWidth: 0,
                                padding:
                                  visibleDays.length >= 6
                                    ? "5px 8px"
                                    : "7px 10px",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: "6px",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "5px",
                                    minWidth: 0,
                                  }}
                                >
                                  {settings.showCode && subject.code && (
                                    <span
                                      style={{
                                        fontSize: "9px",
                                        fontWeight: 700,
                                        color: subject.color,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {subject.code}
                                    </span>
                                  )}
                                  <span
                                    style={{
                                      fontSize: "11px",
                                      fontWeight: 600,
                                      color: palette.cardText,
                                      whiteSpace: "nowrap",
                                      overflow: "hidden",
                                      textOverflow: "ellipsis",
                                    }}
                                  >
                                    {subject.name}
                                  </span>
                                </div>

                                {settings.showQuotaBadge && (
                                  <span
                                    style={{
                                      flexShrink: 0,
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "3px",
                                      borderRadius: "999px",
                                      padding: "1px 5px",
                                      fontSize: "8.5px",
                                      fontWeight: 700,
                                      backgroundColor: isDark
                                        ? quotaTone.bgDark
                                        : quotaTone.bgLight,
                                      color: isDark
                                        ? quotaTone.textDark
                                        : quotaTone.textLight,
                                    }}
                                  >
                                    <span
                                      style={{
                                        width: "5px",
                                        height: "5px",
                                        borderRadius: "999px",
                                        backgroundColor: quotaTone.dot,
                                      }}
                                    />
                                    {summary.remainingQuota < 0
                                      ? "มส."
                                      : `${summary.remainingQuota}`}
                                  </span>
                                )}
                              </div>

                              <div
                                style={{
                                  marginTop: "2px",
                                  display: "flex",
                                  flexWrap: "wrap",
                                  alignItems: "center",
                                  gap: "6px",
                                  fontSize: "9.5px",
                                  color: palette.cardMuted,
                                }}
                              >
                                <span style={{ fontWeight: 600 }}>
                                  {subject.startTime}–{subject.endTime}
                                </span>
                                {settings.showRoom && (
                                  <span>ห้อง {subject.room}</span>
                                )}
                                {settings.showInstructor &&
                                  subject.instructor && (
                                    <span
                                      style={{
                                        whiteSpace: "nowrap",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        maxWidth: "130px",
                                      }}
                                    >
                                      {subject.instructor}
                                    </span>
                                  )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* GRID LAYOUT */
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              minHeight: 0,
            }}
          >
            {/* Day Header Row */}
            <div
              style={{
                display: "flex",
                paddingLeft: "28px",
                gap: "3px",
                marginBottom: "5px",
              }}
            >
              {visibleDays.map((day) => (
                <div
                  key={day}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    fontSize: "10px",
                    fontWeight: 700,
                    padding: "3px 0",
                    borderRadius: "6px",
                    backgroundColor: palette.dayBadgeBg,
                    color: palette.dayBadgeText,
                  }}
                >
                  {DAY_LABELS[day].short}
                </div>
              ))}
            </div>

            {/* Grid Body */}
            <div
              style={{
                flex: 1,
                display: "flex",
                position: "relative",
                minHeight: 0,
              }}
            >
              {/* Time Column */}
              <div
                style={{
                  width: "26px",
                  flexShrink: 0,
                  position: "relative",
                  marginRight: "2px",
                }}
              >
                {gridBounds.hours.map((hour) => {
                  const pct =
                    ((hour * 60 - gridBounds.minHour * 60) /
                      gridBounds.totalMinutes) *
                    100;
                  return (
                    <span
                      key={hour}
                      style={{
                        position: "absolute",
                        top: `${pct}%`,
                        right: "2px",
                        transform: "translateY(-50%)",
                        fontSize: "8px",
                        fontWeight: 600,
                        color: palette.timeText,
                      }}
                    >
                      {String(hour).padStart(2, "0")}
                    </span>
                  );
                })}
              </div>

              {/* Columns Area */}
              <div
                style={{
                  flex: 1,
                  position: "relative",
                  display: "flex",
                  gap: "3px",
                }}
              >
                {/* Horizontal Grid Lines */}
                {gridBounds.hours.map((hour) => {
                  const pct =
                    ((hour * 60 - gridBounds.minHour * 60) /
                      gridBounds.totalMinutes) *
                    100;
                  return (
                    <div
                      key={hour}
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: `${pct}%`,
                        borderTop: `1px solid ${palette.gridLine}`,
                        pointerEvents: "none",
                      }}
                    />
                  );
                })}

                {visibleDays.map((day) => {
                  const daySubjects = groupedByDay.get(day) ?? [];
                  return (
                    <div
                      key={day}
                      style={{
                        flex: 1,
                        position: "relative",
                        minWidth: 0,
                      }}
                    >
                      {daySubjects.map((subject) => {
                        const startMin = timeToMinutes(subject.startTime);
                        const endMin = Math.max(
                          startMin + 30,
                          timeToMinutes(subject.endTime)
                        );
                        const topPct =
                          ((startMin - gridBounds.minHour * 60) /
                            gridBounds.totalMinutes) *
                          100;
                        const heightPct =
                          ((endMin - startMin) / gridBounds.totalMinutes) * 100;
                        const summary = calculateAttendance(subject);
                        const quotaTone = QUOTA_COLORS[summary.status];

                        return (
                          <div
                            key={subject.id}
                            style={{
                              position: "absolute",
                              left: 0,
                              right: 0,
                              top: `${topPct}%`,
                              height: `${heightPct}%`,
                              padding: "4px 3px",
                              borderRadius: "7px",
                              backgroundColor: subject.color,
                              color: "#ffffff",
                              overflow: "hidden",
                              boxSizing: "border-box",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "flex-start",
                              gap: "1px",
                            }}
                          >
                            {settings.showQuotaBadge && (
                              <div
                                style={{
                                  position: "absolute",
                                  top: "3px",
                                  right: "3px",
                                  width: "6px",
                                  height: "6px",
                                  borderRadius: "999px",
                                  backgroundColor: quotaTone.dot,
                                  border: "1px solid #ffffff",
                                }}
                              />
                            )}
                            {settings.showCode && subject.code ? (
                              <span
                                style={{
                                  fontSize: "8px",
                                  fontWeight: 700,
                                  lineHeight: 1.15,
                                  paddingRight: settings.showQuotaBadge
                                    ? "8px"
                                    : 0,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {subject.code}
                              </span>
                            ) : null}
                            <span
                              style={{
                                fontSize: "7.5px",
                                fontWeight: 600,
                                lineHeight: 1.2,
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                              }}
                            >
                              {subject.name}
                            </span>
                            {settings.showRoom && (
                              <span
                                style={{
                                  fontSize: "7px",
                                  opacity: 0.9,
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {subject.room}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);
