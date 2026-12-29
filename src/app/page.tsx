"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Download,
  Plus,
  RotateCcw,
  ShieldAlert,
  Upload,
} from "lucide-react";
import { AttendanceView } from "@/components/AttendanceView";
import { BottomNav, type AppTab } from "@/components/BottomNav";
import { WallpaperView } from "@/components/WallpaperView";
import { SubjectCard } from "@/components/SubjectCard";
import {
  SubjectFormModal,
  type SubjectFormValues,
} from "@/components/SubjectFormModal";
import { useScheduleData } from "@/hooks/useScheduleData";
import { calculateAttendance } from "@/lib/attendance";
import { DAY_LABELS, type DayOfWeek, type Subject } from "@/types/schedule";

const DAY_ORDER: DayOfWeek[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const DAY_INDEX: Record<DayOfWeek, number> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};

type DayFilter = "all" | DayOfWeek;

type ModalState =
  | { open: false }
  | { open: true; mode: "add"; key: string }
  | { open: true; mode: "edit"; subject: Subject; key: string };

export default function HomePage() {
  const {
    subjects,
    isHydrated,
    addSubject,
    updateSubject,
    deleteSubject,
    addAttendanceLog,
    removeAttendanceLog,
    resetToSampleData,
    replaceSubjects,
  } = useScheduleData();

  const [activeTab, setActiveTab] = useState<AppTab>("subjects");
  const [selectedDay, setSelectedDay] = useState<DayFilter>("all");
  const [modal, setModal] = useState<ModalState>({ open: false });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modalCounterRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const overview = useMemo(() => {
    let warning = 0;
    let danger = 0;
    for (const subject of subjects) {
      const { status } = calculateAttendance(subject);
      if (status === "warning") warning += 1;
      else if (status === "danger") danger += 1;
    }
    return { total: subjects.length, warning, danger };
  }, [subjects]);

  const filteredAndSortedSubjects = useMemo(() => {
    const filtered =
      selectedDay === "all"
        ? subjects
        : subjects.filter((subject) => subject.dayOfWeek === selectedDay);

    return [...filtered].sort((a, b) => {
      const dayDiff = DAY_INDEX[a.dayOfWeek] - DAY_INDEX[b.dayOfWeek];
      if (dayDiff !== 0) return dayDiff;
      return a.startTime.localeCompare(b.startTime);
    });
  }, [subjects, selectedDay]);

  const openAddModal = () => {
    modalCounterRef.current += 1;
    setModal({
      open: true,
      mode: "add",
      key: `add-${modalCounterRef.current}`,
    });
  };

  const openEditModal = (subject: Subject) => {
    modalCounterRef.current += 1;
    setModal({
      open: true,
      mode: "edit",
      subject,
      key: `edit-${subject.id}-${modalCounterRef.current}`,
    });
  };

  const closeModal = () => setModal({ open: false });

  const handleFormSubmit = (values: SubjectFormValues) => {
    if (!modal.open) return;
    if (modal.mode === "add") {
      addSubject(values);
      showToast(`เพิ่มวิชา "${values.name}" เรียบร้อยแล้ว`);
    } else {
      updateSubject(modal.subject.id, values);
      showToast(`บันทึกการแก้ไข "${values.name}" แล้ว`);
    }
    closeModal();
  };

  const handleDeleteSubject = (subject: Subject) => {
    deleteSubject(subject.id);
    showToast(`ลบวิชา "${subject.name}" แล้ว`);
  };

  const handleResetSample = () => {
    resetToSampleData();
    setSelectedDay("all");
    showToast("รีเซ็ตกลับเป็นข้อมูลตัวอย่างแล้ว");
  };

  const handleExportJson = () => {
    try {
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        subjects,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `schedule-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast("ส่งออกไฟล์สำรองข้อมูล (.json) แล้ว");
    } catch {
      showToast("ไม่สามารถส่งออกข้อมูลได้");
    }
  };

  const handleImportJson = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed &&
            typeof parsed === "object" &&
            "subjects" in parsed &&
            Array.isArray((parsed as { subjects: unknown }).subjects)
          ? (parsed as { subjects: unknown[] }).subjects
          : null;

      if (!list) {
        showToast("รูปแบบไฟล์สำรองไม่ถูกต้อง");
        return;
      }

      const valid = list.filter((item): item is Subject => {
        if (!item || typeof item !== "object") return false;
        const s = item as Partial<Subject>;
        return (
          typeof s.id === "string" &&
          typeof s.name === "string" &&
          typeof s.room === "string" &&
          typeof s.dayOfWeek === "string" &&
          typeof s.startTime === "string" &&
          typeof s.endTime === "string" &&
          Array.isArray(s.logs)
        );
      });

      if (valid.length === 0 && list.length > 0) {
        showToast("ไม่พบข้อมูลรายวิชาที่ถูกต้องในไฟล์");
        return;
      }

      replaceSubjects(valid);
      setSelectedDay("all");
      showToast(`กู้คืนข้อมูลสำเร็จ ${valid.length} รายวิชา`);
    } catch {
      showToast("ไม่สามารถอ่านไฟล์ JSON ได้");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-28 md:pb-24">
      <main className="mx-auto w-full max-w-2xl px-4 py-5">
        {/* Header */}
        <header className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                ตารางเรียน &amp; โควตาขาดเรียน
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                เกณฑ์เข้าเรียน 80% · เก็บข้อมูลในเครื่องอัตโนมัติ
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportJson}
              />
              <button
                type="button"
                onClick={handleExportJson}
                title="สำรองข้อมูลเป็น JSON"
                aria-label="สำรองข้อมูลเป็น JSON"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">สำรอง</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="กู้คืนข้อมูลจาก JSON"
                aria-label="กู้คืนข้อมูลจาก JSON"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">กู้คืน</span>
              </button>
              <button
                type="button"
                onClick={handleResetSample}
                title="รีเซ็ตข้อมูลตัวอย่าง"
                aria-label="รีเซ็ตข้อมูลตัวอย่าง"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                ทั้งหมด
              </div>
              <p className="mt-0.5 text-xl font-bold text-slate-900">
                {isHydrated ? overview.total : "-"}
              </p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2.5">
              <div className="flex items-center gap-1 text-[11px] text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                ต้องระวัง
              </div>
              <p className="mt-0.5 text-xl font-bold text-amber-700">
                {isHydrated ? overview.warning : "-"}
              </p>
            </div>
            <div className="rounded-xl border border-rose-100 bg-rose-50/70 px-3 py-2.5">
              <div className="flex items-center gap-1 text-[11px] text-rose-700">
                <ShieldAlert className="h-3.5 w-3.5" />
                หมดสิทธิ์สอบ
              </div>
              <p className="mt-0.5 text-xl font-bold text-rose-700">
                {isHydrated ? overview.danger : "-"}
              </p>
            </div>
          </div>
        </header>

        {/* Tab: รายวิชา */}
        {activeTab === "subjects" && (
          <section aria-label="จัดการรายวิชา">
            {/* Day Filter Bar */}
            <div className="mb-3 -mx-4 overflow-x-auto px-4 pb-1">
              <div className="flex w-max gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDay("all")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
                    selectedDay === "all"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  ทั้งหมด
                </button>
                {DAY_ORDER.map((day) => {
                  const isSelected = selectedDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                        isSelected
                          ? "bg-slate-900 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {DAY_LABELS[day].short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section Header + Add Button */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-700">
                {selectedDay === "all"
                  ? `รายวิชาทั้งหมด (${isHydrated ? filteredAndSortedSubjects.length : 0})`
                  : `${DAY_LABELS[selectedDay].full} (${isHydrated ? filteredAndSortedSubjects.length : 0} วิชา)`}
              </h2>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 active:scale-95"
              >
                <Plus className="h-4 w-4" />
                เพิ่มรายวิชา
              </button>
            </div>

            {/* Content */}
            {!isHydrated ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : filteredAndSortedSubjects.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                  <CalendarPlus className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  {selectedDay === "all"
                    ? "ยังไม่มีรายวิชาในตารางเรียน"
                    : `ไม่มีเรียนใน${DAY_LABELS[selectedDay].full}`}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedDay === "all"
                    ? "เพิ่มรายวิชาแรกของคุณเพื่อเริ่มนับโควตาขาดเรียน"
                    : "พักผ่อนได้เลย หรือกดปุ่มด้านล่างเพื่อเพิ่มวิชาในวันนี้"}
                </p>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                  เพิ่มรายวิชา
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAndSortedSubjects.map((subject) => (
                  <SubjectCard
                    key={subject.id}
                    subject={subject}
                    onEdit={openEditModal}
                    onDelete={handleDeleteSubject}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab: เช็กขาด/ลา */}
        {activeTab === "attendance" && (
          <AttendanceView
            subjects={subjects}
            isHydrated={isHydrated}
            onAddLog={addAttendanceLog}
            onRemoveLog={removeAttendanceLog}
            onShowToast={showToast}
            onGoToSubjects={() => setActiveTab("subjects")}
          />
        )}

        {/* Tab: Wallpaper */}
        {activeTab === "wallpaper" && (
          <WallpaperView
            subjects={subjects}
            isHydrated={isHydrated}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      {/* Subject Add/Edit Modal */}
      {modal.open && (
        <SubjectFormModal
          key={modal.key}
          mode={modal.mode}
          initialSubject={modal.mode === "edit" ? modal.subject : undefined}
          defaultDay={selectedDay === "all" ? "mon" : selectedDay}
          onClose={closeModal}
          onSubmit={handleFormSubmit}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-24 pointer-events-none"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
