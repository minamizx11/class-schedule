"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
} from "lucide-react";
import { AttendanceCard } from "@/components/AttendanceCard";
import { AttendanceLogModal } from "@/components/AttendanceLogModal";
import { calculateAttendance } from "@/lib/attendance";
import { getTodayISO } from "@/lib/date";
import type {
  AttendanceLog,
  AttendanceStatus,
  QuotaStatus,
  Subject,
} from "@/types/schedule";

type StatusFilter = "all" | "risk" | "safe";

const STATUS_PRIORITY: Record<QuotaStatus, number> = {
  danger: 0,
  warning: 1,
  safe: 2,
};

const STATUS_THAI: Record<AttendanceStatus, string> = {
  absent: "ขาด",
  late: "สาย",
  leave: "ลา",
};

type AttendanceViewProps = {
  subjects: Subject[];
  isHydrated: boolean;
  onAddLog: (subjectId: string, log: Omit<AttendanceLog, "id">) => void;
  onRemoveLog: (subjectId: string, logId: string) => void;
  onShowToast: (message: string) => void;
  onGoToSubjects: () => void;
};

type LogModalState =
  | { open: false }
  | { open: true; subjectId: string; key: string };

export function AttendanceView({
  subjects,
  isHydrated,
  onAddLog,
  onRemoveLog,
  onShowToast,
  onGoToSubjects,
}: AttendanceViewProps) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [logModal, setLogModal] = useState<LogModalState>({ open: false });
  const modalCounterRef = useRef(0);

  const evaluated = useMemo(() => {
    return subjects
      .map((subject) => ({
        subject,
        summary: calculateAttendance(subject),
      }))
      .sort((a, b) => {
        const priorityDiff =
          STATUS_PRIORITY[a.summary.status] - STATUS_PRIORITY[b.summary.status];
        if (priorityDiff !== 0) return priorityDiff;
        const quotaDiff = a.summary.remainingQuota - b.summary.remainingQuota;
        if (quotaDiff !== 0) return quotaDiff;
        return a.subject.name.localeCompare(b.subject.name, "th");
      });
  }, [subjects]);

  const counts = useMemo(() => {
    let safe = 0;
    let warning = 0;
    let danger = 0;
    const dangerNames: string[] = [];
    const warningNames: string[] = [];

    for (const item of evaluated) {
      const displayName = item.subject.code || item.subject.name;
      if (item.summary.status === "safe") {
        safe += 1;
      } else if (item.summary.status === "warning") {
        warning += 1;
        warningNames.push(displayName);
      } else {
        danger += 1;
        dangerNames.push(displayName);
      }
    }

    return { safe, warning, danger, dangerNames, warningNames };
  }, [evaluated]);

  const filteredItems = useMemo(() => {
    if (filter === "all") return evaluated;
    if (filter === "safe") {
      return evaluated.filter((item) => item.summary.status === "safe");
    }
    return evaluated.filter(
      (item) =>
        item.summary.status === "warning" || item.summary.status === "danger"
    );
  }, [evaluated, filter]);

  const activeModalSubject = useMemo(() => {
    if (!logModal.open) return undefined;
    return subjects.find((s) => s.id === logModal.subjectId);
  }, [logModal, subjects]);

  const handleQuickLog = (subject: Subject, status: AttendanceStatus) => {
    onAddLog(subject.id, {
      date: getTodayISO(),
      status,
    });
    onShowToast(
      `บันทึก "${STATUS_THAI[status]}" วิชา ${subject.code || subject.name} แล้ว`
    );
  };

  const handleOpenLogModal = (subject: Subject) => {
    modalCounterRef.current += 1;
    setLogModal({
      open: true,
      subjectId: subject.id,
      key: `log-${subject.id}-${modalCounterRef.current}`,
    });
  };

  const handleModalSubmit = (payload: {
    status: AttendanceStatus;
    date: string;
    note?: string;
  }) => {
    if (!activeModalSubject) return;
    onAddLog(activeModalSubject.id, payload);
    onShowToast(
      `บันทึก "${STATUS_THAI[payload.status]}" วิชา ${activeModalSubject.code || activeModalSubject.name} แล้ว`
    );
    setLogModal({ open: false });
  };

  const handleRemoveLog = (subjectId: string, logId: string) => {
    onRemoveLog(subjectId, logId);
    onShowToast("ลบประวัติรายการนี้แล้ว");
  };

  if (!isHydrated) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    );
  }

  if (subjects.length === 0) {
    return (
      <section className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
          <ClipboardCheck className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-sm font-bold text-slate-900">
          ยังไม่มีรายวิชาให้เช็กขาด/ลา
        </h2>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          กลับไปเพิ่มรายวิชาในแท็บ &ldquo;รายวิชา&rdquo; ก่อนเพื่อเริ่มติดตามโควตาเข้าเรียน
        </p>
        <button
          type="button"
          onClick={onGoToSubjects}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 active:scale-[0.97]"
        >
          <BookOpen className="h-4 w-4" />
          ไปที่แท็บรายวิชา
        </button>
      </section>
    );
  }

  return (
    <section aria-label="เช็กขาด ลา สาย" className="space-y-4">
      {/* Prominent Alert Banner */}
      {(counts.danger > 0 || counts.warning > 0) && (
        <div
          role="alert"
          className={`rounded-2xl border p-4 shadow-[0_2px_12px_-3px_rgba(15,23,42,0.06)] ${
            counts.danger > 0
              ? "border-rose-200/70 bg-gradient-to-br from-rose-50 to-white text-rose-900"
              : "border-amber-200/70 bg-gradient-to-br from-amber-50 to-white text-amber-900"
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                counts.danger > 0
                  ? "bg-rose-100 text-rose-600"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              {counts.danger > 0 ? (
                <ShieldAlert className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
            </span>
            <div className="space-y-1 text-xs leading-relaxed">
              {counts.danger > 0 && (
                <p>
                  <strong className="font-bold">
                    เสี่ยงติด มส. ({counts.danger} วิชา):
                  </strong>{" "}
                  {counts.dangerNames.join(", ")}
                </p>
              )}
              {counts.warning > 0 && (
                <p>
                  <strong className="font-bold">
                    ใกล้เต็มโควตา ({counts.warning} วิชา):
                  </strong>{" "}
                  {counts.warningNames.join(", ")}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3 Bento Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-emerald-200/60 bg-gradient-to-br from-emerald-50/90 to-white p-3 shadow-[0_2px_10px_-3px_rgba(16,185,129,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-emerald-800/80">
              ปลอดภัย
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-emerald-700">
            {counts.safe}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200/60 bg-gradient-to-br from-amber-50/90 to-white p-3 shadow-[0_2px_10px_-3px_rgba(245,158,11,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-amber-800/80">
              ต้องระวัง
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-amber-700">
            {counts.warning}
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200/60 bg-gradient-to-br from-rose-50/90 to-white p-3 shadow-[0_2px_10px_-3px_rgba(244,63,94,0.08)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-rose-800/80">
              เสี่ยง มส.
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <ShieldAlert className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-rose-600">
            {counts.danger}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-all active:scale-[0.96] ${
            filter === "all"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
              : "bg-white text-slate-600 shadow-[0_2px_10px_-3px_rgba(79,70,229,0.08)] hover:bg-indigo-50/70 hover:text-indigo-700"
          }`}
        >
          ทั้งหมด ({evaluated.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("risk")}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-all active:scale-[0.96] ${
            filter === "risk"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
              : "bg-white text-slate-600 shadow-[0_2px_10px_-3px_rgba(79,70,229,0.08)] hover:bg-indigo-50/70 hover:text-indigo-700"
          }`}
        >
          ต้องระวัง &amp; เสี่ยง ({counts.warning + counts.danger})
        </button>
        <button
          type="button"
          onClick={() => setFilter("safe")}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-all active:scale-[0.96] ${
            filter === "safe"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
              : "bg-white text-slate-600 shadow-[0_2px_10px_-3px_rgba(79,70,229,0.08)] hover:bg-indigo-50/70 hover:text-indigo-700"
          }`}
        >
          ปลอดภัย ({counts.safe})
        </button>
      </div>

      {/* Subject Attendance Cards */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-600">
            ไม่มีรายวิชาในหมวดนี้
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map(({ subject }) => (
            <AttendanceCard
              key={subject.id}
              subject={subject}
              onQuickLog={handleQuickLog}
              onOpenLogModal={handleOpenLogModal}
              onRemoveLog={handleRemoveLog}
            />
          ))}
        </div>
      )}

      {/* Backdate / Note Modal */}
      {logModal.open && activeModalSubject && (
        <AttendanceLogModal
          key={logModal.key}
          subject={activeModalSubject}
          onClose={() => setLogModal({ open: false })}
          onSubmit={handleModalSubmit}
        />
      )}
    </section>
  );
}
