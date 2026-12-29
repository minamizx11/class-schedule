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

const STATUS_BADGE: Record<
  QuotaStatus,
  { label: string; className: string }
> = {
  safe: {
    label: "ปลอดภัย",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  warning: {
    label: "ต้องระวัง",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  danger: {
    label: "หมดสิทธิ์สอบ (มส.)",
    className: "bg-rose-50 text-rose-700 border-rose-200",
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
  const badge = STATUS_BADGE[summary.status];
  const dayInfo = DAY_LABELS[subject.dayOfWeek];
  const colorPreset = getSubjectColorPreset(subject.color);

  return (
    <>
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-slate-300">
        {/* แถบสีประจำวิชา */}
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: subject.color }}
        />

        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {subject.code && (
                  <span
                    className="rounded-md border px-2 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: colorPreset.bgSoft,
                      borderColor: colorPreset.borderSoft,
                      color: colorPreset.textStrong,
                    }}
                  >
                    {subject.code}
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${badge.className}`}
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

              <h3 className="mt-1.5 text-base font-semibold leading-snug text-slate-900">
                {subject.name}
              </h3>
            </div>

            {/* ปุ่มแก้ไข / ลบ */}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit(subject)}
                aria-label={`แก้ไขวิชา ${subject.name}`}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 active:scale-95"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label={`ลบวิชา ${subject.name}`}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 active:scale-95"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* วัน เวลา ห้อง อาจารย์ */}
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
              <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
              {dayInfo.full}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {subject.startTime}–{subject.endTime}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              ห้อง {subject.room}
            </span>
            {subject.instructor && (
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-slate-400" />
                {subject.instructor}
              </span>
            )}
          </div>

          {/* สรุปโควตาแบบกระชับ */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
            <span className="text-slate-500">
              เกณฑ์ {subject.minAttendancePercent}% · {subject.totalSessions}{" "}
              คาบ ·{" "}
              {subject.latePerAbsent > 0
                ? `${subject.latePerAbsent} สาย=1 ขาด`
                : "ไม่นับสาย"}
              {subject.countLeaveAsAbsent ? " · นับลาเป็นขาด" : ""}
            </span>
            <span
              className={`font-semibold ${
                summary.status === "danger"
                  ? "text-rose-600"
                  : summary.status === "warning"
                    ? "text-amber-600"
                    : "text-emerald-600"
              }`}
            >
              {summary.remainingQuota >= 0
                ? `เหลือโควตา ${summary.remainingQuota}/${summary.maxAbsences}`
                : `เกินโควตา ${Math.abs(summary.remainingQuota)} ครั้ง`}
            </span>
          </div>
        </div>
      </article>

      {/* Dialog ยืนยันก่อนลบ */}
      {confirmingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={`delete-title-${subject.id}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmingDelete(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3
              id={`delete-title-${subject.id}`}
              className="mt-3 text-base font-bold text-slate-900"
            >
              ลบรายวิชานี้หรือไม่?
            </h3>
            <p className="mt-1 text-sm text-slate-500">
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
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingDelete(false);
                  onDelete(subject);
                }}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 active:scale-[0.98]"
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
