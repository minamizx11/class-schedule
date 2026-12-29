"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Settings2, X } from "lucide-react";
import {
  DEFAULT_SUBJECT_COLOR,
  SUBJECT_COLORS,
} from "@/lib/colors";
import { DAY_LABELS, type DayOfWeek, type Subject } from "@/types/schedule";

const DAY_ORDER: DayOfWeek[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export type SubjectFormValues = Omit<Subject, "id" | "logs">;

type SubjectFormModalProps = {
  mode: "add" | "edit";
  initialSubject?: Subject;
  defaultDay?: DayOfWeek;
  onClose: () => void;
  onSubmit: (values: SubjectFormValues) => void;
};

export function SubjectFormModal({
  mode,
  initialSubject,
  defaultDay = "mon",
  onClose,
  onSubmit,
}: SubjectFormModalProps) {
  const [name, setName] = useState(initialSubject?.name ?? "");
  const [code, setCode] = useState(initialSubject?.code ?? "");
  const [room, setRoom] = useState(initialSubject?.room ?? "");
  const [instructor, setInstructor] = useState(
    initialSubject?.instructor ?? ""
  );
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(
    initialSubject?.dayOfWeek ?? defaultDay
  );
  const [startTime, setStartTime] = useState(
    initialSubject?.startTime ?? "09:00"
  );
  const [endTime, setEndTime] = useState(initialSubject?.endTime ?? "12:00");
  const [color, setColor] = useState(
    initialSubject?.color ?? DEFAULT_SUBJECT_COLOR
  );

  // ส่วนตั้งค่าเกณฑ์เข้าเรียน (พับเปิดได้)
  const [showCriteria, setShowCriteria] = useState(false);
  const [totalSessions, setTotalSessions] = useState(
    String(initialSubject?.totalSessions ?? 15)
  );
  const [minAttendancePercent, setMinAttendancePercent] = useState(
    String(initialSubject?.minAttendancePercent ?? 80)
  );
  const [latePerAbsent, setLatePerAbsent] = useState(
    String(initialSubject?.latePerAbsent ?? 3)
  );
  const [countLeaveAsAbsent, setCountLeaveAsAbsent] = useState(
    initialSubject?.countLeaveAsAbsent ?? false
  );

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedRoom = room.trim();

    if (!trimmedName) {
      setError("กรุณากรอกชื่อวิชา");
      return;
    }
    if (!trimmedRoom) {
      setError("กรุณากรอกห้องเรียน");
      return;
    }
    if (!startTime || !endTime || endTime <= startTime) {
      setError("เวลาเลิกเรียนต้องมากกว่าเวลาเริ่มเรียน");
      return;
    }

    const parsedSessions = Number(totalSessions);
    const parsedMinPercent = Number(minAttendancePercent);
    const parsedLate = Number(latePerAbsent);

    if (!Number.isFinite(parsedSessions) || parsedSessions < 1) {
      setShowCriteria(true);
      setError("จำนวนคาบทั้งหมดต้องอย่างน้อย 1 คาบ");
      return;
    }
    if (
      !Number.isFinite(parsedMinPercent) ||
      parsedMinPercent < 0 ||
      parsedMinPercent > 100
    ) {
      setShowCriteria(true);
      setError("เกณฑ์เข้าเรียนขั้นต่ำต้องอยู่ระหว่าง 0–100%");
      return;
    }
    if (!Number.isFinite(parsedLate) || parsedLate < 0) {
      setShowCriteria(true);
      setError("จำนวนสายต่อ 1 ขาดต้องเป็น 0 ขึ้นไป");
      return;
    }

    setError(null);
    onSubmit({
      name: trimmedName,
      code: code.trim() || undefined,
      room: trimmedRoom,
      instructor: instructor.trim() || undefined,
      dayOfWeek,
      startTime,
      endTime,
      color,
      totalSessions: Math.round(parsedSessions),
      minAttendancePercent: Math.round(parsedMinPercent),
      latePerAbsent: Math.floor(parsedLate),
      countLeaveAsAbsent,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl md:max-w-lg md:rounded-2xl">
        {/* Handle bar (mobile) */}
        <div className="flex justify-center pt-2.5 md:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-200" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h2
            id="subject-form-title"
            className="text-base font-bold text-slate-900"
          >
            {mode === "add" ? "เพิ่มรายวิชาใหม่" : "แก้ไขรายวิชา"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            {/* ชื่อวิชา */}
            <div>
              <label
                htmlFor="subj-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                ชื่อวิชา <span className="text-rose-500">*</span>
              </label>
              <input
                id="subj-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น โครงสร้างข้อมูลและอัลกอริทึม"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
                required
              />
            </div>

            {/* รหัสวิชา + ห้องเรียน */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="subj-code"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  รหัสวิชา{" "}
                  <span className="font-normal text-slate-400">(ไม่บังคับ)</span>
                </label>
                <input
                  id="subj-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="เช่น CS201"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
                />
              </div>
              <div>
                <label
                  htmlFor="subj-room"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  ห้องเรียน <span className="text-rose-500">*</span>
                </label>
                <input
                  id="subj-room"
                  type="text"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  placeholder="เช่น SC-302"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
                  required
                />
              </div>
            </div>

            {/* อาจารย์ */}
            <div>
              <label
                htmlFor="subj-instructor"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                ชื่ออาจารย์{" "}
                <span className="font-normal text-slate-400">(ไม่บังคับ)</span>
              </label>
              <input
                id="subj-instructor"
                type="text"
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder="เช่น ผศ.ดร.สมชาย ใจดี"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
              />
            </div>

            {/* วันเรียน */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                วันเรียน
              </span>
              <div className="grid grid-cols-7 gap-1.5">
                {DAY_ORDER.map((day) => {
                  const selected = dayOfWeek === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setDayOfWeek(day)}
                      className={`rounded-xl py-2 text-xs font-semibold transition active:scale-95 ${
                        selected
                          ? "bg-slate-900 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {DAY_LABELS[day].short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* เวลาเรียน */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="subj-start"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  เวลาเริ่มเรียน
                </label>
                <input
                  id="subj-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="subj-end"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  เวลาเลิกเรียน
                </label>
                <input
                  id="subj-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-900/5"
                  required
                />
              </div>
            </div>

            {/* สีประจำวิชา */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700">
                สีประจำวิชา
              </span>
              <div className="flex flex-wrap gap-2.5">
                {SUBJECT_COLORS.map((preset) => {
                  const selected =
                    color.toLowerCase() === preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setColor(preset.hex)}
                      title={preset.label}
                      aria-label={`เลือกสี${preset.label}`}
                      aria-pressed={selected}
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition active:scale-90 ${
                        selected
                          ? "ring-2 ring-slate-900 ring-offset-2"
                          : "hover:scale-105"
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    >
                      {selected && (
                        <Check className="h-4 w-4 text-white" strokeWidth={3} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ตั้งค่าเกณฑ์เข้าเรียน (Collapsible) */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70">
              <button
                type="button"
                onClick={() => setShowCriteria((prev) => !prev)}
                className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100/70"
              >
                <span className="inline-flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-slate-500" />
                  ตั้งค่าเกณฑ์เข้าเรียน
                  <span className="font-normal text-slate-400">
                    ({totalSessions || 15} คาบ · {minAttendancePercent || 80}%)
                  </span>
                </span>
                {showCriteria ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showCriteria && (
                <div className="space-y-3 border-t border-slate-200/80 bg-white px-4 py-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="subj-sessions"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        จำนวนคาบทั้งหมด
                      </label>
                      <input
                        id="subj-sessions"
                        type="number"
                        min={1}
                        max={200}
                        value={totalSessions}
                        onChange={(e) => setTotalSessions(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-400 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="subj-min-percent"
                        className="mb-1 block text-xs font-medium text-slate-600"
                      >
                        เกณฑ์เข้าเรียนขั้นต่ำ (%)
                      </label>
                      <input
                        id="subj-min-percent"
                        type="number"
                        min={0}
                        max={100}
                        value={minAttendancePercent}
                        onChange={(e) =>
                          setMinAttendancePercent(e.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-400 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="subj-late-ratio"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      มาสายกี่ครั้ง = ขาด 1 ครั้ง{" "}
                      <span className="text-slate-400">(0 = ไม่นับรวม)</span>
                    </label>
                    <input
                      id="subj-late-ratio"
                      type="number"
                      min={0}
                      max={20}
                      value={latePerAbsent}
                      onChange={(e) => setLatePerAbsent(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-400 focus:bg-white"
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                    <div>
                      <p className="text-xs font-medium text-slate-800">
                        นับวันลาเป็นขาด
                      </p>
                      <p className="text-[11px] text-slate-500">
                        เปิดถ้าอาจารย์นับวันลาหักโควตาขาดด้วย
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={countLeaveAsAbsent}
                      onClick={() => setCountLeaveAsAbsent((prev) => !prev)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                        countLeaveAsAbsent ? "bg-slate-900" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                          countLeaveAsAbsent ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex gap-2.5 border-t border-slate-100 bg-white px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:pb-3.5">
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
              {mode === "add" ? "เพิ่มรายวิชา" : "บันทึกการแก้ไข"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
