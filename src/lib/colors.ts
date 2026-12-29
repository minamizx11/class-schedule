export type SubjectColorPreset = {
  id: string;
  label: string;
  hex: string;
  bgSoft: string;
  borderSoft: string;
  textStrong: string;
};

export const SUBJECT_COLORS: SubjectColorPreset[] = [
  {
    id: "indigo",
    label: "คราม",
    hex: "#6366f1",
    bgSoft: "#eef2ff",
    borderSoft: "#c7d2fe",
    textStrong: "#3730a3",
  },
  {
    id: "sky",
    label: "ฟ้า",
    hex: "#0ea5e9",
    bgSoft: "#f0f9ff",
    borderSoft: "#bae6fd",
    textStrong: "#075985",
  },
  {
    id: "emerald",
    label: "เขียวมรกต",
    hex: "#10b981",
    bgSoft: "#ecfdf5",
    borderSoft: "#a7f3d0",
    textStrong: "#065f46",
  },
  {
    id: "teal",
    label: "เขียวน้ำทะเล",
    hex: "#14b8a6",
    bgSoft: "#f0fdfa",
    borderSoft: "#99f6e4",
    textStrong: "#115e59",
  },
  {
    id: "amber",
    label: "เหลืองอำพัน",
    hex: "#f59e0b",
    bgSoft: "#fffbeb",
    borderSoft: "#fde68a",
    textStrong: "#92400e",
  },
  {
    id: "orange",
    label: "ส้ม",
    hex: "#f97316",
    bgSoft: "#fff7ed",
    borderSoft: "#fed7aa",
    textStrong: "#9a3412",
  },
  {
    id: "rose",
    label: "ชมพูกุหลาบ",
    hex: "#f43f5e",
    bgSoft: "#fff1f2",
    borderSoft: "#fecdd3",
    textStrong: "#9f1239",
  },
  {
    id: "violet",
    label: "ม่วง",
    hex: "#8b5cf6",
    bgSoft: "#f5f3ff",
    borderSoft: "#ddd6fe",
    textStrong: "#5b21b6",
  },
  {
    id: "blue",
    label: "น้ำเงิน",
    hex: "#3b82f6",
    bgSoft: "#eff6ff",
    borderSoft: "#bfdbfe",
    textStrong: "#1e40af",
  },
];

export const DEFAULT_SUBJECT_COLOR = SUBJECT_COLORS[0].hex;

export function getSubjectColorPreset(hex: string): SubjectColorPreset {
  const normalized = hex.trim().toLowerCase();
  const exact = SUBJECT_COLORS.find(
    (preset) => preset.hex.toLowerCase() === normalized
  );
  if (exact) return exact;

  // รองรับสีเก่าจากข้อมูลตัวอย่าง เช่น #ef4444 -> จับคู่โทนใกล้เคียง
  if (normalized === "#ef4444") {
    return SUBJECT_COLORS.find((preset) => preset.id === "rose") ?? SUBJECT_COLORS[0];
  }

  return SUBJECT_COLORS[0];
}
