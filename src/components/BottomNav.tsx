"use client";

import { BookOpen, ClipboardCheck, Smartphone } from "lucide-react";

export type AppTab = "subjects" | "attendance" | "wallpaper";

type NavItem = {
  id: AppTab;
  label: string;
  icon: typeof BookOpen;
};

const NAV_ITEMS: NavItem[] = [
  { id: "subjects", label: "รายวิชา", icon: BookOpen },
  { id: "attendance", label: "เช็กขาด/ลา", icon: ClipboardCheck },
  { id: "wallpaper", label: "Wallpaper", icon: Smartphone },
];

type BottomNavProps = {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
};

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
      <nav
        aria-label="เมนูหลัก"
        className="pointer-events-auto w-full max-w-[348px] rounded-full border border-white/80 bg-white/85 p-1.5 shadow-[0_8px_32px_rgba(15,23,42,0.10)] ring-1 ring-indigo-950/[0.04] backdrop-blur-xl"
      >
        <div className="grid grid-cols-3 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-full px-3 py-2 text-[11px] font-semibold transition-all duration-200 active:scale-[0.96] ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                    : "text-slate-500 hover:bg-indigo-50/70 hover:text-indigo-700"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={isActive ? 2.25 : 1.9} />
                <span className="leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
