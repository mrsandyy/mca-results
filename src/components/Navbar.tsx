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
  { id: 'directory', label: 'Discovery', icon: Users },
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
    <header className="sticky top-0 z-40 h-(--site-header-height) w-full border-b border-[#262626] bg-[#0A0A0A]/80 backdrop-blur-md">
      <div className="mx-auto grid h-full max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 md:flex md:justify-between md:px-6">
        {/* Left brand metadata inspired by nitrr.mrsandy.in */}
        <button
          type="button"
          onClick={() => onSelectTab('recap')}
          className="flex min-h-11 items-center gap-2 text-left font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#EDEDED] transition-opacity hover:opacity-80"
        >
          <span aria-hidden="true" className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span className="whitespace-nowrap">NIT RAIPUR</span>
          <span className="text-[#525252]">·</span>
          <span className="whitespace-nowrap text-[#A3A3A3]">MCA III</span>
          <span className="hidden text-[#525252] lg:inline">·</span>
          <span className="hidden whitespace-nowrap text-[#737373] lg:inline">AUTUMN 2026</span>
        </button>

        {/* Center nav */}
        <nav aria-label="Main navigation" className="col-span-2 row-start-2 grid grid-cols-4 items-center gap-1 md:flex">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-11 items-center justify-center gap-1 rounded-md px-1 py-1.5 text-xs font-medium whitespace-nowrap transition-colors md:min-h-0 md:gap-1.5 md:px-2.5 ${
                  active
                    ? 'bg-[#1A1A1A] text-[#F5F5F5] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]'
                    : 'text-[#888888] hover:bg-[#141414] hover:text-[#E5E5E5]'
                }`}
              >
                <Icon aria-hidden="true" className="hidden h-3.5 w-3.5 md:block" />
                <span>{tab.label}</span>
                {tab.id === 'compare' && compareCount > 0 && (
                  <span className="rounded bg-indigo-500/20 px-1 py-0.5 md:ml-0.5 md:px-1.5 font-mono text-[10px] text-indigo-300">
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
          aria-label="Find student"
          className="col-start-2 row-start-1 flex min-h-11 items-center gap-2 md:min-h-0 rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1 text-xs text-[#888888] transition-colors hover:border-[#404040] hover:text-[#EDEDED]"
        >
          <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">Find student</span>
          <kbd className="hidden rounded whitespace-nowrap md:inline border border-[#2E2E2E] bg-[#181818] px-1.5 py-0.5 font-mono text-[10px] text-[#A3A3A3]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Hairline scroll progress */}
      <div
        className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-left bg-gradient-to-r from-[#F5F5F5]/30 via-[#A5B4FC] to-[#F5F5F5] transition-transform duration-75 motion-reduce:transition-none"
        style={{ transform: `scaleX(${scrollRatio})` }}
      />
    </header>
  );
}
