"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { AttendanceLog, Subject } from "@/types/schedule";

const STORAGE_KEY = "thai-schedule-quota:v1";

export const SAMPLE_SUBJECTS: Subject[] = [
  {
    id: "sample-cs201",
    code: "CS201",
    name: "โครงสร้างข้อมูลและอัลกอริทึม",
    instructor: "ผศ.ดร.สมชาย ใจดี",
    room: "SC-302",
    dayOfWeek: "mon",
    startTime: "09:00",
    endTime: "12:00",
    color: "#3b82f6",
    totalSessions: 15,
    minAttendancePercent: 80,
    countLeaveAsAbsent: false,
    latePerAbsent: 3,
    logs: [
      {
        id: "log-cs201-1",
        date: "2026-12-07",
        status: "late",
        note: "รถติดหน้ามอ",
      },
      {
        id: "log-cs201-2",
        date: "2026-12-14",
        status: "late",
        note: "ฝนตกหนัก",
      },
    ],
  },
  {
    id: "sample-math102",
    code: "MATH102",
    name: "แคลคูลัส 2",
    instructor: "อ.ปิยะนุช ศรีสุข",
    room: "ENG-204",
    dayOfWeek: "tue",
    startTime: "13:00",
    endTime: "16:00",
    color: "#f59e0b",
    totalSessions: 15,
    minAttendancePercent: 80,
    countLeaveAsAbsent: true,
    latePerAbsent: 3,
    logs: [
      {
        id: "log-math102-1",
        date: "2026-12-01",
        status: "absent",
        note: "ตื่นสาย",
      },
      {
        id: "log-math102-2",
        date: "2026-12-15",
        status: "leave",
        note: "ลากิจครอบครัว",
      },
    ],
  },
  {
    id: "sample-gen111",
    code: "GEN111",
    name: "ภาษาอังกฤษเพื่อการสื่อสาร",
    instructor: "อ.วิภาดา รัตนกุล",
    room: "LA-105",
    dayOfWeek: "wed",
    startTime: "09:30",
    endTime: "11:30",
    color: "#ef4444",
    totalSessions: 15,
    minAttendancePercent: 80,
    countLeaveAsAbsent: false,
    latePerAbsent: 2,
    logs: [
      {
        id: "log-gen111-1",
        date: "2026-11-25",
        status: "absent",
        note: "ไม่สบาย",
      },
      {
        id: "log-gen111-2",
        date: "2026-12-02",
        status: "absent",
      },
      {
        id: "log-gen111-3",
        date: "2026-12-09",
        status: "absent",
      },
      {
        id: "log-gen111-4",
        date: "2026-12-16",
        status: "late",
      },
      {
        id: "log-gen111-5",
        date: "2026-12-23",
        status: "late",
      },
    ],
  },
  {
    id: "sample-stat205",
    code: "STAT205",
    name: "ความน่าจะเป็นและสถิติ",
    instructor: "รศ.ดร.ธนพล วัฒนา",
    room: "SC-501",
    dayOfWeek: "thu",
    startTime: "13:30",
    endTime: "16:30",
    color: "#10b981",
    totalSessions: 15,
    minAttendancePercent: 80,
    countLeaveAsAbsent: false,
    latePerAbsent: 0,
    logs: [
      {
        id: "log-stat205-1",
        date: "2026-12-10",
        status: "leave",
        note: "เข้าร่วมกิจกรรมคณะ",
      },
      {
        id: "log-stat205-2",
        date: "2026-12-17",
        status: "late",
        note: "วิชานี้ไม่นับสายรวมเป็นขาด",
      },
    ],
  },
];

const SERVER_SNAPSHOT: Subject[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSubjects: Subject[] = SAMPLE_SUBJECTS;

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function writeToStorage(subjects: Subject[]): void {
  try {
    const raw = JSON.stringify(subjects);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedSubjects = subjects;
  } catch {
    cachedSubjects = subjects;
  }
  emitChange();
}

function getClientSnapshot(): Subject[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const initialRaw = JSON.stringify(SAMPLE_SUBJECTS);
      window.localStorage.setItem(STORAGE_KEY, initialRaw);
      cachedRaw = initialRaw;
      cachedSubjects = SAMPLE_SUBJECTS;
      return cachedSubjects;
    }
    if (raw !== cachedRaw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        cachedRaw = raw;
        cachedSubjects = parsed as Subject[];
      } else {
        cachedRaw = raw;
        cachedSubjects = SAMPLE_SUBJECTS;
      }
    }
    return cachedSubjects;
  } catch {
    return cachedSubjects;
  }
}

function getServerSnapshot(): Subject[] {
  return SERVER_SNAPSHOT;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedRaw = null;
      listener();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function subscribeHydration(): () => void {
  return () => {};
}

export function useScheduleData() {
  const subjects = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const addSubject = useCallback(
    (input: Omit<Subject, "id" | "logs"> & { logs?: AttendanceLog[] }) => {
      const current = getClientSnapshot();
      const newSubject: Subject = {
        ...input,
        id: createId("subj"),
        logs: input.logs ?? [],
      };
      writeToStorage([...current, newSubject]);
      return newSubject;
    },
    []
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<Omit<Subject, "id">>) => {
      const current = getClientSnapshot();
      writeToStorage(
        current.map((subject) =>
          subject.id === id ? { ...subject, ...patch } : subject
        )
      );
    },
    []
  );

  const deleteSubject = useCallback((id: string) => {
    const current = getClientSnapshot();
    writeToStorage(current.filter((subject) => subject.id !== id));
  }, []);

  const addAttendanceLog = useCallback(
    (subjectId: string, logInput: Omit<AttendanceLog, "id">) => {
      const current = getClientSnapshot();
      const newLog: AttendanceLog = {
        ...logInput,
        id: createId("log"),
      };
      writeToStorage(
        current.map((subject) =>
          subject.id === subjectId
            ? { ...subject, logs: [...subject.logs, newLog] }
            : subject
        )
      );
      return newLog;
    },
    []
  );

  const removeAttendanceLog = useCallback((subjectId: string, logId: string) => {
    const current = getClientSnapshot();
    writeToStorage(
      current.map((subject) =>
        subject.id === subjectId
          ? { ...subject, logs: subject.logs.filter((l) => l.id !== logId) }
          : subject
      )
    );
  }, []);

  const resetToSampleData = useCallback(() => {
    writeToStorage(SAMPLE_SUBJECTS);
  }, []);

  const replaceSubjects = useCallback((nextSubjects: Subject[]) => {
    writeToStorage(nextSubjects);
  }, []);

  return {
    subjects,
    isHydrated,
    addSubject,
    updateSubject,
    deleteSubject,
    addAttendanceLog,
    removeAttendanceLog,
    resetToSampleData,
    replaceSubjects,
  };
}
