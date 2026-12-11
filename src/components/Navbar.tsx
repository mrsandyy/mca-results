import { Search } from 'lucide-react';

export type ActiveTab = 'recap' | 'directory' | 'compare' | 'lab';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  compareCount: number;
  onOpenCommand: () => void;
}

const TABS = [
  { id: 'recap', label: 'Recap' },
  { id: 'directory', label: 'Discovery' },
  { id: 'compare', label: 'Compare' },
  { id: 'lab', label: 'Lab' },
] as const;

export function Navbar({ activeTab, onSelectTab, compareCount, onOpenCommand }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center px-4 sm:px-6 md:grid-cols-[1fr_auto_1fr]">
        <button
          type="button"
          onClick={() => onSelectTab('recap')}
          className="min-h-tap justify-self-start text-left font-mono text-xs font-semibold tracking-wide text-ink"
        >
          NIT RAIPUR <span className="text-quiet">/ MCA III</span>
        </button>

        <nav aria-label="Primary" className="col-span-2 row-start-2 flex items-center gap-4 md:col-span-1 md:row-start-auto md:gap-6">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex min-h-tap items-center gap-1 border-b-2 text-sm font-semibold ${
                activeTab === tab.id ? 'border-accent text-accent' : 'border-transparent text-quiet hover:text-ink'
              }`}
            >
              {tab.label}
              {tab.id === 'compare' && compareCount > 0 && (
                <span className="font-mono text-micro text-accent">{compareCount}</span>
              )}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={onOpenCommand}
          className="col-start-2 row-start-1 flex min-h-tap items-center gap-2 justify-self-end text-sm text-copy hover:text-accent md:col-start-3"
        >
          <Search className="h-4 w-4" aria-hidden />
          Find result
          <kbd className="hidden border border-line px-1.5 font-mono text-micro lg:inline">Ctrl K</kbd>
        </button>
      </div>
    </header>
  );
}
