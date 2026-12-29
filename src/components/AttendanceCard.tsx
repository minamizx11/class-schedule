"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { calculateAttendance } from "@/lib/attendance";
import { getSubjectColorPreset } from "@/lib/colors";
import { formatThaiDate } from "@/lib/date";
import type {
  AttendanceStatus,
  QuotaStatus,
  Subject,
} from "@/types/schedule";

const STATUS_BADGE: Record<
  QuotaStatus,
  { label: string; className: string; barClass: string }
> = {
  safe: {
    label: "ปลอดภัย",
    className: "bg-emerald-50/90 text-emerald-700 ring-1 ring-emerald-600/15",
    barClass: "bg-emerald-500",
  },
  warning: {
    label: "ต้องระวัง",
    className: "bg-amber-50/90 text-amber-700 ring-1 ring-amber-600/15",
    barClass: "bg-amber-500",
  },
  danger: {
    label: "เสี่ยง มส.",
    className: "bg-rose-50/90 text-rose-700 ring-1 ring-rose-600/15",
    barClass: "bg-rose-500",
  },
};

const LOG_STYLE: Record<
  AttendanceStatus,
  { label: string; className: string }
> = {
  absent: {
    label: "ขาด",
    className: "bg-rose-100 text-rose-700",
  },
  late: {
    label: "สาย",
    className: "bg-amber-100 text-amber-700",
  },
  leave: {
    label: "ลา",
    className: "bg-sky-100 text-sky-700",
  },
};

type AttendanceCardProps = {
  subject: Subject;
  onQuickLog: (subject: Subject, status: AttendanceStatus) => void;
  onOpenLogModal: (subject: Subject) => void;
  onRemoveLog: (subjectId: string, logId: string) => void;
};

export function AttendanceCard({
  subject,
  onQuickLog,
  onOpenLogModal,
  onRemoveLog,
}: AttendanceCardProps) {
  const [showHistory, setShowHistory] = useState(false);

  const summary = useMemo(() => calculateAttendance(subject), [subject]);
  const badge = STATUS_BADGE[summary.status];
  const colorPreset = getSubjectColorPreset(subject.color);

  const sortedLogs = useMemo(() => {
    return [...subject.logs].sort((a, b) => b.date.localeCompare(a.date));
  }, [subject.logs]);

  const progressPercent = useMemo(() => {
    if (summary.maxAbsences <= 0) {
      return summary.effectiveAbsences > 0 ? 100 : 0;
    }
    return Math.min(
      100,
      Math.max(0, Math.round((summary.effectiveAbsences / summary.maxAbsences) * 100))
    );
  }, [summary.effectiveAbsences, summary.maxAbsences]);

  const ruleText = useMemo(() => {
    const lateRule =
      subject.latePerAbsent > 0
        ? `${subject.latePerAbsent} สาย = 1 ขาด${
            summary.lateRemainder > 0
              ? ` (สะสม ${summary.lateRemainder}/${subject.latePerAbsent})`
              : ""
          }`
        : "ไม่นับสายเป็นขาด";
    const leaveRule = subject.countLeaveAsAbsent
      ? "นับวันลาเป็นขาด"
      : "ไม่นับวันลา";
    return `${lateRule} · ${leaveRule}`;
  }, [subject.latePerAbsent, subject.countLeaveAsAbsent, summary.lateRemainder]);

  const quotaText =
    summary.remainingQuota < 0
      ? `เกินโควตา ${Math.abs(summary.remainingQuota)} ครั้ง (เสี่ยงติด มส.)`
      : summary.remainingQuota === 0
        ? "เต็มโควตาแล้ว ห้ามขาดเพิ่ม"
        : `ขาดได้อีก ${summary.remainingQuota} ครั้ง (ใช้ไป ${summary.effectiveAbsences}/${summary.maxAbsences})`;

  return (
    <article className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.06),0_1px_3px_rgba(15,23,42,0.03)] transition-all duration-200 hover:shadow-[0_6px_20px_-4px_rgba(15,23,42,0.09)]">
      <div className="flex gap-3.5">
        {/* แถบสีมนด้านซ้าย */}
        <div
          aria-hidden="true"
          className="w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: subject.color }}
        />

        <div className="min-w-0 flex-1">
          {/* Title & Status Badge */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {subject.code && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide"
                    style={{
                      backgroundColor: colorPreset.bgSoft,
                      color: colorPreset.textStrong,
                    }}
                  >
                    {subject.code}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                >
                  {summary.status === "safe" && (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  {summary.status === "warning" && (
                    <AlertTriangle className="h-3 w-3" />
                  )}
                  {summary.status === "danger" && (
                    <ShieldAlert className="h-3 w-3" />
                  )}
                  {badge.label}
                </span>
              </div>
              <h3 className="mt-2 text-[15px] font-bold leading-snug text-slate-900 sm:text-base">
                {subject.name}
              </h3>
            </div>
            <div className="shrink-0 rounded-xl bg-slate-50 px-2.5 py-1.5 text-right">
              <span className="block text-[10px] font-medium text-slate-400">
                เข้าเรียน
              </span>
              <p className="text-sm font-bold text-slate-800">
                {summary.attendancePercent}%
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <span
                className={`text-xs font-semibold ${
                  summary.status === "danger"
                    ? "text-rose-600"
                    : summary.status === "warning"
                      ? "text-amber-700"
                      : "text-emerald-700"
                }`}
              >
                {quotaText}
              </span>
              <span className="shrink-0 text-[11px] text-slate-400">
                เกณฑ์ {subject.minAttendancePercent}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${badge.barClass}`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Summary Breakdown + Rule */}
          <div className="mt-3 rounded-xl bg-slate-50/80 px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-700">
              <span>
                ขาด <strong className="text-rose-600">{summary.absentCount}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <span>
                สาย <strong className="text-amber-600">{summary.lateCount}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <span>
                ลา <strong className="text-sky-600">{summary.leaveCount}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <span>
                รวมสุทธิ{" "}
                <strong className="text-slate-900">
                  {summary.effectiveAbsences}
                </strong>
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">{ruleText}</p>
          </div>

          {/* One-Tap Quick Actions */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onQuickLog(subject, "absent")}
              className="inline-flex items-center justify-center gap-1 rounded-full border border-rose-200/80 bg-rose-50/90 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 active:scale-[0.96]"
            >
              <Plus className="h-3.5 w-3.5" />
              ขาด
            </button>
            <button
              type="button"
              onClick={() => onQuickLog(subject, "late")}
              className="inline-flex items-center justify-center gap-1 rounded-full border border-amber-200/80 bg-amber-50/90 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100 active:scale-[0.96]"
            >
              <Plus className="h-3.5 w-3.5" />
              สาย
            </button>
            <button
              type="button"
              onClick={() => onQuickLog(subject, "leave")}
              className="inline-flex items-center justify-center gap-1 rounded-full border border-sky-200/80 bg-sky-50/90 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 active:scale-[0.96]"
            >
              <Plus className="h-3.5 w-3.5" />
              ลา
            </button>
          </div>

          {/* Backdate / Note Modal Button */}
          <button
            type="button"
            onClick={() => onOpenLogModal(subject)}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
          >
            <CalendarPlus className="h-3.5 w-3.5 text-slate-500" />
            บันทึกย้อนหลัง / ใส่เหตุผล
          </button>

          {/* Collapsible History */}
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
            >
              <span className="inline-flex items-center gap-1.5">
                <History className="h-3.5 w-3.5 text-slate-400" />
                ประวัติ ({subject.logs.length} รายการ)
              </span>
              {showHistory ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {showHistory && (
              <div className="mt-2 space-y-1.5">
                {sortedLogs.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-center text-xs text-slate-400">
                    ยังไม่มีประวัติการขาด / ลา / สาย
                  </p>
                ) : (
                  sortedLogs.map((log) => {
                    const style = LOG_STYLE[log.status];
                    return (
                      <div
                        key={log.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${style.className}`}
                            >
                              {style.label}
                            </span>
                            <span className="text-xs font-medium text-slate-700">
                              {formatThaiDate(log.date)}
                            </span>
                          </div>
                          {log.note && (
                            <p className="mt-0.5 break-words text-[11px] text-slate-500">
                              {log.note}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveLog(subject.id, log.id)}
                          aria-label="ลบประวัติรายการนี้"
                          className="shrink-0 rounded-full p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-90"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
