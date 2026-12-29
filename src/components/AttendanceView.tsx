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
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 active:scale-95"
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
          className={`rounded-2xl border p-4 ${
            counts.danger > 0
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {counts.danger > 0 ? (
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            )}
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

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5">
          <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            ปลอดภัย
          </div>
          <p className="mt-0.5 text-xl font-bold text-emerald-700">
            {counts.safe}
          </p>
        </div>
        <div className="rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2.5">
          <div className="flex items-center gap-1 text-[11px] font-medium text-amber-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            ต้องระวัง
          </div>
          <p className="mt-0.5 text-xl font-bold text-amber-700">
            {counts.warning}
          </p>
        </div>
        <div className="rounded-xl border border-rose-100 bg-rose-50/70 px-3 py-2.5">
          <div className="flex items-center gap-1 text-[11px] font-medium text-rose-700">
            <ShieldAlert className="h-3.5 w-3.5" />
            เสี่ยง มส.
          </div>
          <p className="mt-0.5 text-xl font-bold text-rose-700">
            {counts.danger}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
            filter === "all"
              ? "bg-slate-900 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          ทั้งหมด ({evaluated.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("risk")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
            filter === "risk"
              ? "bg-slate-900 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          ต้องระวัง &amp; เสี่ยง ({counts.warning + counts.danger})
        </button>
        <button
          type="button"
          onClick={() => setFilter("safe")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
            filter === "safe"
              ? "bg-slate-900 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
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
