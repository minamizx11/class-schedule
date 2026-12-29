"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coffee,
  Download,
  MapPin,
  MoreHorizontal,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { AttendanceView } from "@/components/AttendanceView";
import { BottomNav, type AppTab } from "@/components/BottomNav";
import { SubjectCard } from "@/components/SubjectCard";
import {
  SubjectFormModal,
  type SubjectFormValues,
} from "@/components/SubjectFormModal";
import { WallpaperView } from "@/components/WallpaperView";
import { useScheduleData } from "@/hooks/useScheduleData";
import { calculateAttendance } from "@/lib/attendance";
import { DAY_LABELS, type DayOfWeek, type Subject } from "@/types/schedule";

const DAY_ORDER: DayOfWeek[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const JS_DAY_TO_KEY: DayOfWeek[] = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
];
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

type HeroClassState =
  | { kind: "ongoing"; subject: Subject; todayLabel: string }
  | { kind: "upcoming-today"; subject: Subject; todayLabel: string }
  | {
      kind: "done-today";
      todayLabel: string;
      nextSubject?: Subject;
    }
  | {
      kind: "free-today";
      todayLabel: string;
      nextSubject?: Subject;
    };

function getHeroClassState(subjects: Subject[]): HeroClassState {
  const now = new Date();
  const todayKey = JS_DAY_TO_KEY[now.getDay()];
  const todayLabel = DAY_LABELS[todayKey].full;
  const nowHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;

  const todaySubjects = subjects
    .filter((s) => s.dayOfWeek === todayKey)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const ongoing = todaySubjects.find(
    (s) => s.startTime <= nowHHMM && s.endTime > nowHHMM
  );
  if (ongoing) {
    return { kind: "ongoing", subject: ongoing, todayLabel };
  }

  const upcomingToday = todaySubjects.find((s) => s.startTime > nowHHMM);
  if (upcomingToday) {
    return { kind: "upcoming-today", subject: upcomingToday, todayLabel };
  }

  // หาคาบถัดไปในวันข้างหน้า (1–6 วันถัดไป)
  let nextSubject: Subject | undefined;
  const todayIdx = DAY_INDEX[todayKey];
  for (let offset = 1; offset <= 6; offset += 1) {
    const checkDay = DAY_ORDER[(todayIdx + offset) % 7];
    const dayList = subjects
      .filter((s) => s.dayOfWeek === checkDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (dayList.length > 0) {
      nextSubject = dayList[0];
      break;
    }
  }

  if (todaySubjects.length > 0) {
    return { kind: "done-today", todayLabel, nextSubject };
  }
  return { kind: "free-today", todayLabel, nextSubject };
}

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modalCounterRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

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

  const heroState = useMemo<HeroClassState | null>(() => {
    if (!isHydrated) return null;
    return getHeroClassState(subjects);
  }, [isHydrated, subjects]);

  const daysWithSubjects = useMemo(() => {
    const set = new Set<DayOfWeek>();
    for (const subject of subjects) {
      set.add(subject.dayOfWeek);
    }
    return set;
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
    setMenuOpen(false);
    resetToSampleData();
    setSelectedDay("all");
    showToast("รีเซ็ตกลับเป็นข้อมูลตัวอย่างแล้ว");
  };

  const handleExportJson = () => {
    setMenuOpen(false);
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
    <div className="min-h-screen pb-32">
      <main className="mx-auto w-full max-w-2xl px-4 pt-5 sm:pt-7">
        {/* Header */}
        <header className="mb-5">
          <div className="flex items-start justify-between gap-3 px-0.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-500/15">
                  <Sparkles className="h-3 w-3 text-indigo-500" />
                  เกณฑ์ 80%
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  เก็บข้อมูลในเครื่อง
                </span>
              </div>
              <h1 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                ตารางเรียน &amp; โควตาขาดเรียน
              </h1>
            </div>

            {/* Data Menu Dropdown */}
            <div ref={menuRef} className="relative shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportJson}
              />
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="จัดการข้อมูล"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/90 text-slate-600 shadow-[0_4px_16px_-4px_rgba(79,70,229,0.14)] backdrop-blur-md transition hover:bg-white hover:text-indigo-700 active:scale-95"
              >
                <MoreHorizontal className="h-5 w-5" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 z-30 mt-2 w-52 origin-top-right overflow-hidden rounded-2xl border border-indigo-100/80 bg-white/95 p-1.5 shadow-[0_12px_32px_-8px_rgba(79,70,229,0.18)] backdrop-blur-xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExportJson}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:bg-indigo-50/70 hover:text-indigo-700"
                  >
                    <Download className="h-4 w-4 text-indigo-400" />
                    สำรองข้อมูล (.json)
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:bg-indigo-50/70 hover:text-indigo-700"
                  >
                    <Upload className="h-4 w-4 text-indigo-400" />
                    กู้คืนข้อมูล (.json)
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleResetSample}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    รีเซ็ตข้อมูลตัวอย่าง
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Indigo-Periwinkle Hero Card */}
          <div className="relative mt-4 overflow-hidden rounded-3xl bg-gradient-to-br from-[#6366F1] via-indigo-600 to-[#7C83FD] p-5 text-white shadow-[0_12px_28px_-8px_rgba(99,102,241,0.45)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 left-1/3 h-28 w-28 rounded-full bg-indigo-300/20 blur-2xl"
            />

            {!heroState ? (
              <div className="h-20 animate-pulse rounded-2xl bg-white/15" />
            ) : heroState.kind === "ongoing" ||
              heroState.kind === "upcoming-today" ? (
              <div className="relative">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        heroState.kind === "ongoing"
                          ? "bg-emerald-300 animate-pulse"
                          : "bg-amber-200"
                      }`}
                    />
                    {heroState.kind === "ongoing"
                      ? "กำลังเรียนตอนนี้"
                      : `คาบถัดไป · ${heroState.todayLabel}`}
                  </span>
                  {heroState.subject.code && (
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                      {heroState.subject.code}
                    </span>
                  )}
                </div>

                <h2 className="mt-2.5 text-lg font-bold leading-snug tracking-tight">
                  {heroState.subject.name}
                </h2>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-indigo-100">
                  <span className="inline-flex items-center gap-1.5 font-medium text-white">
                    <Clock className="h-3.5 w-3.5 text-indigo-200" />
                    {heroState.subject.startTime}–{heroState.subject.endTime} น.
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-indigo-200" />
                    ห้อง {heroState.subject.room}
                  </span>
                </div>
              </div>
            ) : (
              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
                    <Coffee className="h-3 w-3" />
                    {heroState.todayLabel}
                  </span>
                  <h2 className="mt-2.5 text-base font-bold leading-snug sm:text-lg">
                    {heroState.kind === "done-today"
                      ? "เรียนครบแล้ววันนี้ พักผ่อนได้เลย"
                      : "วันนี้ไม่มีเรียน พักผ่อนได้เลย"}
                  </h2>
                  {heroState.nextSubject ? (
                    <p className="mt-1.5 text-xs text-indigo-100">
                      คาบถัดไป:{" "}
                      <span className="font-semibold text-white">
                        {DAY_LABELS[heroState.nextSubject.dayOfWeek].short}{" "}
                        {heroState.nextSubject.startTime} ·{" "}
                        {heroState.nextSubject.name}
                      </span>
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-indigo-100">
                      เพิ่มรายวิชาเพื่อเริ่มต้นจัดตารางเรียนของคุณ
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 3 Pastel Bento Summary Cards */}
          <div className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl bg-indigo-50/80 p-3.5 shadow-[0_4px_20px_-4px_rgba(79,70,229,0.08)] ring-1 ring-indigo-100/80">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-indigo-700/80">
                  ทั้งหมด
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-indigo-600 shadow-xs">
                  <BookOpen className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-indigo-950">
                {isHydrated ? overview.total : "–"}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-indigo-600/70">
                รายวิชา
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50/90 p-3.5 shadow-[0_4px_20px_-4px_rgba(245,158,11,0.10)] ring-1 ring-amber-100/90">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-amber-800/80">
                  ต้องระวัง
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-amber-600 shadow-xs">
                  <AlertTriangle className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-amber-700">
                {isHydrated ? overview.warning : "–"}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-amber-700/70">
                ใกล้เต็มโควตา
              </p>
            </div>

            <div className="rounded-2xl bg-rose-50/90 p-3.5 shadow-[0_4px_20px_-4px_rgba(244,63,94,0.10)] ring-1 ring-rose-100/90">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-rose-800/80">
                  เสี่ยง มส.
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-rose-600 shadow-xs">
                  <ShieldAlert className="h-3.5 w-3.5" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600">
                {isHydrated ? overview.danger : "–"}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-rose-600/70">
                เกินโควตา
              </p>
            </div>
          </div>
        </header>

        {/* Tab: รายวิชา */}
        {activeTab === "subjects" && (
          <section aria-label="จัดการรายวิชา">
            {/* Horizontal Day Filter Pills */}
            <div className="no-scrollbar -mx-4 mb-4 overflow-x-auto px-4 pb-1.5">
              <div className="flex w-max items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedDay("all")}
                  className={`flex flex-col items-center rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.96] ${
                    selectedDay === "all"
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                      : "bg-white text-slate-600 shadow-[0_2px_10px_-3px_rgba(79,70,229,0.08)] hover:bg-indigo-50/70 hover:text-indigo-700"
                  }`}
                >
                  <span>ทั้งหมด</span>
                </button>
                {DAY_ORDER.map((day) => {
                  const isSelected = selectedDay === day;
                  const hasClass = isHydrated && daysWithSubjects.has(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`relative flex min-w-[46px] flex-col items-center justify-center rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.96] ${
                        isSelected
                          ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                          : "bg-white text-slate-600 shadow-[0_2px_10px_-3px_rgba(79,70,229,0.08)] hover:bg-indigo-50/70 hover:text-indigo-700"
                      }`}
                    >
                      <span>{DAY_LABELS[day].short}</span>
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 h-1 w-1 rounded-full transition-opacity ${
                          hasClass
                            ? isSelected
                              ? "bg-white/90 opacity-100"
                              : "bg-indigo-500 opacity-100"
                            : "opacity-0"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section Title + Add Button */}
            <div className="mb-3.5 flex items-center justify-between gap-2 px-0.5">
              <h2 className="text-sm font-bold text-slate-800">
                {selectedDay === "all"
                  ? `รายวิชาทั้งหมด (${isHydrated ? filteredAndSortedSubjects.length : 0})`
                  : `${DAY_LABELS[selectedDay].full} (${isHydrated ? filteredAndSortedSubjects.length : 0} วิชา)`}
              </h2>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-200 transition-all hover:bg-indigo-700 active:scale-[0.97]"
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
                    className="h-36 animate-pulse rounded-2xl bg-white shadow-[0_4px_20px_-4px_rgba(79,70,229,0.08)]"
                  />
                ))}
              </div>
            ) : filteredAndSortedSubjects.length === 0 ? (
              <div className="flex flex-col items-center rounded-3xl border border-dashed border-indigo-200 bg-white/85 px-6 py-11 text-center shadow-[0_4px_20px_-4px_rgba(79,70,229,0.06)]">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <CalendarPlus className="h-6 w-6" />
                </div>
                <p className="mt-3.5 text-sm font-bold text-slate-800">
                  {selectedDay === "all"
                    ? "ยังไม่มีรายวิชาในตารางเรียน"
                    : `ไม่มีเรียนใน${DAY_LABELS[selectedDay].full}`}
                </p>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                  {selectedDay === "all"
                    ? "เพิ่มรายวิชาแรกของคุณเพื่อเริ่มนับโควตาขาดเรียนและสร้าง Wallpaper"
                    : "พักผ่อนได้เลย หรือกดปุ่มด้านล่างเพื่อเพิ่มวิชาในวันนี้"}
                </p>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 active:scale-[0.97]"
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

      {/* Floating Pill Bottom Navigation */}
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
          className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-950/95 px-4 py-2.5 text-xs font-medium text-white shadow-xl backdrop-blur-md">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
