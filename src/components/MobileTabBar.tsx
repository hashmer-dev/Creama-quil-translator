import React from "react";
import { Feather, History, Languages, MessageCircle } from "lucide-react";

export type MobileNavTab = "translate" | "polish" | "chat" | "history";

interface MobileTabBarProps {
  activeTab: MobileNavTab;
  historyCount: number;
  onChangeTab: (tab: MobileNavTab) => void;
}

export const MobileTabBar: React.FC<MobileTabBarProps> = ({
  activeTab,
  historyCount,
  onChangeTab,
}) => {
  const tabs: Array<{
    id: MobileNavTab;
    label: string;
    icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  }> = [
    { id: "translate", label: "Translate", icon: Languages },
    { id: "polish", label: "Polish", icon: Feather },
    { id: "chat", label: "Chat", icon: MessageCircle },
    { id: "history", label: "History", icon: History },
  ];

  return (
    <nav
      aria-label="Mobile app navigation"
      className="clay-bottom-dock fixed bottom-0 left-0 right-0 z-40 border-t border-[#2C1A12]/10 md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4 items-center px-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className="relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C86D51]"
            >
              <span
                className={`relative flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-150 ${
                  isActive ? "clay-pill-active" : "text-[#6B4B39]"
                }`}
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden={true} />
                {tab.id === "history" && historyCount > 0 && (
                  <span
                    className={`font-mono-tabular absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      isActive
                        ? "bg-[#2C1A12] text-[#FFFBF5]"
                        : "bg-[#C86D51] text-[#FFFBF5]"
                    }`}
                  >
                    {historyCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[11px] leading-none tracking-tight ${
                  isActive ? "font-bold text-[#2C1A12]" : "font-medium text-[#6B4B39]"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
