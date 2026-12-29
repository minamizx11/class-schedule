"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  Pencil,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";
import { calculateAttendance } from "@/lib/attendance";
import { getSubjectColorPreset } from "@/lib/colors";
import {
  DAY_LABELS,
  type QuotaStatus,
  type Subject,
} from "@/types/schedule";

const STATUS_STYLE: Record<
  QuotaStatus,
  { label: string; badgeClass: string; barClass: string; textClass: string }
> = {
  safe: {
    label: "ปลอดภัย",
    badgeClass: "bg-emerald-50/90 text-emerald-700 ring-1 ring-emerald-600/15",
    barClass: "bg-emerald-500",
    textClass: "text-emerald-700",
  },
  warning: {
    label: "ต้องระวัง",
    badgeClass: "bg-amber-50/90 text-amber-700 ring-1 ring-amber-600/15",
    barClass: "bg-amber-500",
    textClass: "text-amber-700",
  },
  danger: {
    label: "หมดสิทธิ์สอบ (มส.)",
    badgeClass: "bg-rose-50/90 text-rose-700 ring-1 ring-rose-600/15",
    barClass: "bg-rose-500",
    textClass: "text-rose-600",
  },
};

type SubjectCardProps = {
  subject: Subject;
  onEdit: (subject: Subject) => void;
  onDelete: (subject: Subject) => void;
};

export function SubjectCard({ subject, onEdit, onDelete }: SubjectCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const summary = calculateAttendance(subject);
  const tone = STATUS_STYLE[summary.status];
  const dayInfo = DAY_LABELS[subject.dayOfWeek];
  const colorPreset = getSubjectColorPreset(subject.color);

  const progressPercent =
    summary.maxAbsences <= 0
      ? summary.effectiveAbsences > 0
        ? 100
        : 0
      : Math.min(
          100,
          Math.max(
            0,
            Math.round((summary.effectiveAbsences / summary.maxAbsences) * 100)
          )
        );

  return (
    <>
      <article className="group rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.06),0_1px_3px_rgba(15,23,42,0.03)] transition-all duration-200 hover:shadow-[0_6px_20px_-4px_rgba(15,23,42,0.09)]">
        <div className="flex gap-3.5">
          {/* แถบสีมนด้านซ้าย */}
          <div
            aria-hidden="true"
            className="w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: subject.color }}
          />

          <div className="min-w-0 flex-1">
            {/* Top Row: Badges + Actions */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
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
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone.badgeClass}`}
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
                    {tone.label}
                  </span>
                </div>

                <h3 className="mt-2 text-[15px] font-bold leading-snug text-slate-900 sm:text-base">
                  {subject.name}
                </h3>
              </div>

              {/* ปุ่มแก้ไข / ลบ */}
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(subject)}
                  aria-label={`แก้ไขวิชา ${subject.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 active:scale-90"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  aria-label={`ลบวิชา ${subject.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-90"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Meta Info */}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                {dayInfo.full}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {subject.startTime}–{subject.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                ห้อง {subject.room}
              </span>
              {subject.instructor && (
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  {subject.instructor}
                </span>
              )}
            </div>

            {/* Mini Progress Bar + Quota Footer */}
            <div className="mt-3.5 rounded-xl bg-slate-50/80 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-500">
                  เกณฑ์ {subject.minAttendancePercent}% · {subject.totalSessions}{" "}
                  คาบ
                </span>
                <span className={`font-semibold ${tone.textClass}`}>
                  {summary.remainingQuota >= 0
                    ? `เหลือโควตา ${summary.remainingQuota}/${summary.maxAbsences}`
                    : `เกินโควตา ${Math.abs(summary.remainingQuota)} ครั้ง`}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${tone.barClass}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Dialog ยืนยันก่อนลบ */}
      {confirmingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[3px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={`delete-title-${subject.id}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmingDelete(false);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3
              id={`delete-title-${subject.id}`}
              className="mt-3.5 text-base font-bold text-slate-900"
            >
              ลบรายวิชานี้หรือไม่?
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              ต้องการลบ{" "}
              <span className="font-semibold text-slate-800">
                {subject.code ? `${subject.code} ` : ""}
                {subject.name}
              </span>{" "}
              และประวัติการขาด/ลาทั้งหมดของวิชานี้ใช่ไหม
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="flex-1 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingDelete(false);
                  onDelete(subject);
                }}
                className="flex-1 rounded-full bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-[0.98]"
              >
                ลบวิชา
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
