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
    <nav
      aria-label="เมนูหลัก"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:bottom-5 md:mx-auto md:max-w-md md:rounded-2xl md:border md:shadow-lg md:shadow-slate-900/5"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-3 px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] md:pb-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2 text-[11px] font-medium transition active:scale-95 ${
                isActive
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={isActive ? 2.25 : 2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
