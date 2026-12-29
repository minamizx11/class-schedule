export type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type AttendanceStatus = "absent" | "late" | "leave";

export type AttendanceLog = {
  id: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  note?: string;
};

export type Subject = {
  id: string;
  code?: string;
  name: string;
  instructor?: string;
  room: string;
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  color: string;
  totalSessions: number;
  minAttendancePercent: number;
  countLeaveAsAbsent: boolean;
  latePerAbsent: number; // 0 = ไม่นับสายรวมเป็นขาด
  logs: AttendanceLog[];
};

export type WallpaperTheme = "light" | "dark" | "pastel" | "minimal";

export type QuotaStatus = "safe" | "warning" | "danger";

export type AttendanceSummary = {
  absentCount: number;
  lateCount: number;
  leaveCount: number;
  lateAsAbsent: number;
  lateRemainder: number;
  leaveAsAbsent: number;
  effectiveAbsences: number;
  maxAbsences: number;
  remainingQuota: number;
  attendancePercent: number;
  status: QuotaStatus;
};

export const DAY_LABELS: Record<DayOfWeek, { short: string; full: string }> = {
  mon: { short: "จ.", full: "วันจันทร์" },
  tue: { short: "อ.", full: "วันอังคาร" },
  wed: { short: "พ.", full: "วันพุธ" },
  thu: { short: "พฤ.", full: "วันพฤหัสบดี" },
  fri: { short: "ศ.", full: "วันศุกร์" },
  sat: { short: "ส.", full: "วันเสาร์" },
  sun: { short: "อา.", full: "วันอาทิตย์" },
};
