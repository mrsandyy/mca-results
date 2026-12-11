import { useEffect, useMemo, useRef, useState } from 'react';
import { GitCompare, Search, Sparkles, X } from 'lucide-react';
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
          s.enrollmentNo.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [query, students]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20"
      onClick={onClose}
    >
      <div
        className=" w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 text-quiet" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Find a result"
            placeholder="Name, roll or enrollment number"
            className="w-full bg-transparent text-sm text-ink placeholder-quiet focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded p-1 text-quiet hover:bg-raised hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          <div className="px-2 py-1.5 font-mono text-micro uppercase tracking-[0.12em] text-quiet">
            {query.trim() ? `Matches (${matches.length})` : 'Recent exam results'}
          </div>

          {matches.map((s) => (
            <button
              key={s.rollNo}
              type="button"
              onClick={() => {
                onSelectStudent(s);
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-raised"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-quiet">{s.rollNo}</span>
                  <span className="truncate text-sm font-medium text-ink">{s.name}</span>
                </div>
                <div className="mt-0.5 font-mono text-micro text-quiet">
                  {s.result} · {s.oCount} O grades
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
                <span className="result-action text-caption">View <span className="hidden sm:inline">result</span> ↗</span>
              </div>
            </button>
          ))}

          {matches.length === 0 && (
            <div className="px-3 py-6 text-center text-xs text-quiet">
              No matching result. Check the name or roll number.
            </div>
          )}

          <div className="mt-2 border-t border-line pt-2">
            <div className="px-2 py-1 font-mono text-micro uppercase tracking-[0.12em] text-quiet">
              Quick Actions
            </div>
            <button
              type="button"
              onClick={() => {
                onRandomBattle();
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-copy hover:bg-raised"
            >
              <span className="flex items-center gap-2">
                <GitCompare className="h-3.5 w-3.5 text-indigo-400" />
                Compare two random results
              </span>
              <span className="font-mono text-micro text-quiet">COMPARE</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('lab');
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-copy hover:bg-raised"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                Open grade simulator
              </span>
              <span className="font-mono text-micro text-quiet">LAB</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
