import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, GitCompare, Search, Sparkles, X } from 'lucide-react';
import type { EnrichedStudent } from '../types';
import type { ActiveTab } from './Navbar';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  students: EnrichedStudent[];
  onSelectStudent: (student: EnrichedStudent) => void;
  onNavigate: (tab: ActiveTab) => void;
  onRandomBattle: () => void;
}

export function CommandPalette({
  open,
  onClose,
  students,
  onSelectStudent,
  onNavigate,
  onRandomBattle,
}: CommandPaletteProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <CommandPaletteContent
      onClose={onClose}
      students={students}
      onSelectStudent={onSelectStudent}
      onNavigate={onNavigate}
      onRandomBattle={onRandomBattle}
    />
  );
}

function CommandPaletteContent({
  onClose,
  students,
  onSelectStudent,
  onNavigate,
  onRandomBattle,
}: Omit<CommandPaletteProps, 'open'>) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [...students]
        .sort((a, b) => (b.spi ?? -1) - (a.spi ?? -1))
        .slice(0, 7);
    }
    return students
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.rollNo.includes(q) ||
          s.enrollmentNo.toLowerCase().includes(q) ||
          s.archetype.title.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [query, students]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-enter w-full max-w-xl overflow-hidden rounded-xl border border-[#2E2E2E] bg-[#111111] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#262626] px-4 py-3">
          <Search className="h-4 w-4 text-[#737373]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, roll no (25223068), enrollment, or archetype..."
            className="w-full bg-transparent text-sm text-[#F5F5F5] placeholder-[#666666] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#737373] hover:bg-[#1E1E1E] hover:text-[#EDEDED]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          <div className="px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#666666]">
            {query.trim() ? `Matches (${matches.length})` : 'Top Scholars & Quick Jump'}
          </div>

          {matches.map((s) => (
            <button
              key={s.rollNo}
              type="button"
              onClick={() => {
                onSelectStudent(s);
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-[#1A1A1A]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#888888]">{s.rollNo}</span>
                  <span className="truncate text-sm font-medium text-[#F5F5F5]">{s.name}</span>
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#666666]">
                  {s.archetype.title} · {s.oCount} O-grades
                </div>
              </div>
              <div className="ml-3 flex items-center gap-3 shrink-0">
                <span
                  className={`font-mono text-xs font-semibold ${
                    s.result === 'PASS' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {s.spi !== null ? `SPI ${s.spi.toFixed(2)}` : 'FAIL'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[#525252]" />
              </div>
            </button>
          ))}

          {matches.length === 0 && (
            <div className="px-3 py-6 text-center text-xs text-[#666666]">
              No matching student found. Note: Roll 25223079 had no Sem III result published.
            </div>
          )}

          <div className="mt-2 border-t border-[#222222] pt-2">
            <div className="px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#666666]">
              Quick Actions
            </div>
            <button
              type="button"
              onClick={() => {
                onRandomBattle();
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-[#D4D4D4] hover:bg-[#1A1A1A]"
            >
              <span className="flex items-center gap-2">
                <GitCompare className="h-3.5 w-3.5 text-indigo-400" />
                Launch Random 1v1 Head-to-Head Battle
              </span>
              <span className="font-mono text-[10px] text-[#666666]">COMPARE</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('lab');
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-[#D4D4D4] hover:bg-[#1A1A1A]"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                Open What-If SPI & Target CPI Simulator
              </span>
              <span className="font-mono text-[10px] text-[#666666]">LAB</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
