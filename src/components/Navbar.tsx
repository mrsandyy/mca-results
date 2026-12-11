import { useEffect, useState } from 'react';
import { BarChart3, FlaskConical, GitCompare, Search, Users } from 'lucide-react';

export type ActiveTab = 'recap' | 'directory' | 'compare' | 'lab';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  compareCount: number;
  onOpenCommand: () => void;
}

const TABS: { id: ActiveTab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'recap', label: 'Recap', icon: BarChart3 },
  { id: 'directory', label: 'Directory', icon: Users },
  { id: 'compare', label: 'Compare', icon: GitCompare },
  { id: 'lab', label: 'Lab & Sim', icon: FlaskConical },
];

export function Navbar({ activeTab, onSelectTab, compareCount, onOpenCommand }: NavbarProps) {
  const [scrollRatio, setScrollRatio] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setScrollRatio(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeTab]);

  return (
    <>
      <header className="sticky top-0 z-40 h-[52px] w-full border-b border-[#262626] bg-[#0A0A0A]/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
          {/* Left brand metadata inspired by nitrr.mrsandy.in */}
          <button
            type="button"
            onClick={() => onSelectTab('recap')}
            className="flex items-center gap-2 text-left font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#EDEDED] transition-opacity hover:opacity-80"
          >
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            <span>NIT RAIPUR</span>
            <span className="text-[#525252]">·</span>
            <span className="text-[#A3A3A3]">MCA III</span>
            <span className="hidden text-[#525252] sm:inline">·</span>
            <span className="hidden text-[#737373] sm:inline">AUTUMN 2026</span>
          </button>

          {/* Center nav */}
          <nav className="flex items-center gap-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                    active
                      ? 'bg-[#1A1A1A] text-[#F5F5F5] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]'
                      : 'text-[#888888] hover:bg-[#141414] hover:text-[#E5E5E5]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  {tab.id === 'compare' && compareCount > 0 && (
                    <span className="ml-0.5 rounded bg-indigo-500/20 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300">
                      {compareCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Command Palette button */}
          <button
            type="button"
            onClick={onOpenCommand}
            className="flex items-center gap-2 rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1 text-xs text-[#888888] transition-colors hover:border-[#404040] hover:text-[#EDEDED]"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Find student...</span>
            <kbd className="rounded border border-[#2E2E2E] bg-[#181818] px-1.5 py-0.5 font-mono text-[10px] text-[#A3A3A3]">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Hairline scroll progress */}
        <div
          className="h-[2px] w-full origin-left bg-gradient-to-r from-[#F5F5F5]/30 via-[#A5B4FC] to-[#F5F5F5] transition-transform duration-75"
          style={{ transform: `scaleX(${scrollRatio})` }}
        />
      </header>
    </>
  );
}
