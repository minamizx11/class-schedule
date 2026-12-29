"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from "lucide-react";
import { calculateAttendance } from "@/lib/attendance";
import { getTodayISO } from "@/lib/date";
import type { AttendanceStatus, Subject } from "@/types/schedule";

const STATUS_OPTIONS: {
  id: AttendanceStatus;
  label: string;
  activeClass: string;
  inactiveClass: string;
}[] = [
  {
    id: "absent",
    label: "ขาด",
    activeClass: "bg-rose-600 text-white border-rose-600 shadow-xs",
    inactiveClass:
      "border-slate-200 bg-white text-slate-600 hover:bg-rose-50 hover:text-rose-700",
  },
  {
    id: "late",
    label: "สาย",
    activeClass: "bg-amber-500 text-white border-amber-500 shadow-xs",
    inactiveClass:
      "border-slate-200 bg-white text-slate-600 hover:bg-amber-50 hover:text-amber-700",
  },
  {
    id: "leave",
    label: "ลา",
    activeClass: "bg-sky-600 text-white border-sky-600 shadow-xs",
    inactiveClass:
      "border-slate-200 bg-white text-slate-600 hover:bg-sky-50 hover:text-sky-700",
  },
];

type AttendanceLogModalProps = {
  subject: Subject;
  initialStatus?: AttendanceStatus;
  onClose: () => void;
  onSubmit: (payload: {
    status: AttendanceStatus;
    date: string;
    note?: string;
  }) => void;
};

export function AttendanceLogModal({
  subject,
  initialStatus = "absent",
  onClose,
  onSubmit,
}: AttendanceLogModalProps) {
  const [status, setStatus] = useState<AttendanceStatus>(initialStatus);
  const [date, setDate] = useState<string>(() => getTodayISO());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const currentSummary = useMemo(
    () => calculateAttendance(subject),
    [subject]
  );

  const previewSummary = useMemo(() => {
    const projected: Subject = {
      ...subject,
      logs: [
        ...subject.logs,
        {
          id: "preview",
          date,
          status,
        },
      ],
    };
    return calculateAttendance(projected);
  }, [subject, date, status]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!date) {
      setError("กรุณาเลือกวันที่");
      return;
    }
    setError(null);
    onSubmit({
      status,
      date,
      note: note.trim() || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attendance-log-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl md:max-w-md md:rounded-2xl">
        {/* Handle bar (mobile) */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-200" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div className="min-w-0">
            <h2
              id="attendance-log-title"
              className="text-base font-bold text-slate-900"
            >
              บันทึกการขาด / ลา / สาย
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {subject.code ? `${subject.code} · ` : ""}
              {subject.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:pb-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          {/* Status */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-slate-700">
              ประเภทการบันทึก
            </span>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_OPTIONS.map((option) => {
                const selected = status === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStatus(option.id)}
                    aria-pressed={selected}
                    className={`rounded-xl border py-2.5 text-sm font-semibold transition active:scale-95 ${
                      selected ? option.activeClass : option.inactiveClass
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date */}
          <div>
            <label
              htmlFor="log-date"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              วันที่
            </label>
            <input
              id="log-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
              required
            />
          </div>

          {/* Note */}
          <div>
            <label
              htmlFor="log-note"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              หมายเหตุ{" "}
              <span className="font-normal text-slate-400">(ไม่บังคับ)</span>
            </label>
            <input
              id="log-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น ป่วย, รถติด, มีใบรับรองแพทย์"
              maxLength={120}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
            />
          </div>

          {/* Live Preview */}
          <div
            className={`rounded-xl border p-3.5 text-xs ${
              previewSummary.status === "danger"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : previewSummary.status === "warning"
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            <div className="flex items-start gap-2">
              {previewSummary.status === "danger" ? (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              ) : previewSummary.status === "warning" ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <div className="space-y-0.5">
                <p className="font-semibold">
                  {previewSummary.remainingQuota < 0
                    ? `คำเตือน: หลังบันทึกจะเกินโควตา ${Math.abs(previewSummary.remainingQuota)} ครั้ง (หลุดเกณฑ์ ${subject.minAttendancePercent}% / เสี่ยงติด มส.)`
                    : previewSummary.remainingQuota === 0
                      ? "หลังบันทึกจะเต็มโควตาแล้ว ห้ามขาดเพิ่มอีก"
                      : `หลังบันทึกจะเหลือโควตาขาดได้อีก ${previewSummary.remainingQuota} ครั้ง`}
                </p>
                <p className="opacity-80">
                  นับขาดสุทธิ: {currentSummary.effectiveAbsences} →{" "}
                  {previewSummary.effectiveAbsences} /{" "}
                  {previewSummary.maxAbsences} ครั้ง (เข้าเรียน{" "}
                  {previewSummary.attendancePercent}%)
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98]"
            >
              บันทึก
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
