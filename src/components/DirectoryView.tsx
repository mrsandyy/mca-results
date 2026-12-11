import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Check,
  Download,
  GitCompare,
  LayoutGrid,
  List,
  Search,
} from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent, GradeLetter } from '../types';
import {
  exportStudentsCsv,
  GRADE_BADGE_CLASSES,
  GRADE_ORDER,
  SHORT_SUBJECT_NAMES,
  SUBJECT_CODES,
} from '../utils/analytics';

interface DirectoryViewProps {
  batch: BatchAnalytics;
  compareRolls: string[];
  onToggleCompare: (rollNo: string) => void;
  onSelectStudent: (student: EnrichedStudent) => void;
}

type FilterMode = 'all' | 'pass' | 'fail' | '9plus' | '8plus' | 'glowup';
type SortField = 'spiRank' | 'cpiRank' | 'rollNo' | 'name' | 'delta' | string;

export function DirectoryView({
  batch,
  compareRolls,
  onToggleCompare,
  onSelectStudent,
}: DirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<GradeLetter | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<SortField>('spiRank');
  const [sortAsc, setSortAsc] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const toolbarRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const toolbar = toolbarRef.current;
    const table = tableRef.current;
    if (!toolbar || !table) return;

    const keepHeadingsVisible = () => {
      const title = toolbar.getBoundingClientRect();
      const offset = Math.max(0, title.bottom - table.getBoundingClientRect().top - table.clientTop);
      table.style.setProperty('--discovery-toolbar-space', `${Math.ceil(title.height)}px`);
      table.style.setProperty('--discovery-column-offset', `${Math.ceil(offset)}px`);
    };

    // The table can scroll on its own or move under the sticky toolbar as the page scrolls.
    const observer = new ResizeObserver(keepHeadingsVisible);
    observer.observe(toolbar);
    window.addEventListener('scroll', keepHeadingsVisible, { passive: true });
    keepHeadingsVisible();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', keepHeadingsVisible);
    };
  }, [viewMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = batch.students.filter((s) => {
      if (q) {
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.rollNo.includes(q) ||
          s.enrollmentNo.toLowerCase().includes(q) ||
          s.fatherName.toLowerCase().includes(q) ||
          s.archetype.title.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filterMode === 'pass' && s.result !== 'PASS') return false;
      if (filterMode === 'fail' && s.result === 'PASS') return false;
      if (filterMode === '9plus' && (s.spi ?? 0) < 9.0) return false;
      if (filterMode === '8plus' && (s.spi ?? 0) < 8.0) return false;
      if (filterMode === 'glowup' && (s.delta ?? -1) <= 0) return false;

      if (subjectFilter !== 'ALL' && gradeFilter !== 'ALL') {
        if (s.subjectMap[subjectFilter]?.grade !== gradeFilter) return false;
      } else if (gradeFilter !== 'ALL') {
        if (!s.subjects.some((sub) => sub.grade === gradeFilter)) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'spiRank') {
        cmp = (a.spiRank ?? 999) - (b.spiRank ?? 999) || b.estimatedSpi - a.estimatedSpi;
      } else if (sortBy === 'cpiRank') {
        cmp = (a.cpiRank ?? 999) - (b.cpiRank ?? 999) || b.estimatedSpi - a.estimatedSpi;
      } else if (sortBy === 'rollNo') {
        cmp = a.rollNo.localeCompare(b.rollNo);
      } else if (sortBy === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortBy === 'delta') {
        cmp = (b.delta ?? -99) - (a.delta ?? -99);
      } else {
        // Sort by specific subject GP descending by default
        const gpA = a.subjectMap[sortBy]?.gradePoint ?? -1;
        const gpB = b.subjectMap[sortBy]?.gradePoint ?? -1;
        cmp = gpB - gpA || (b.spi ?? 0) - (a.spi ?? 0);
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [batch.students, query, filterMode, subjectFilter, gradeFilter, sortBy, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div ref={toolbarRef} className="discovery-toolbar flex flex-wrap items-end justify-between gap-x-4 gap-y-3 py-2">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
            DIRECTORY & LEADERBOARD · {batch.students.length} RECORDS
          </span>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-[#F5F5F5]">
            Everyone’s Result
          </h1>
          <p className="mt-2 text-sm text-[#A3A3A3]">
            Open a result to see grades and download Wrapped.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportStudentsCsv(filtered)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2A2A] bg-[#141414] px-3 py-1.5 font-mono text-xs text-[#E5E5E5] transition-colors hover:border-[#454545] hover:bg-[#1C1C1C]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV ({filtered.length})
          </button>

          <div className="flex rounded-lg border border-[#262626] bg-[#111111] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`rounded-md p-1.5 ${
                viewMode === 'table' ? 'bg-[#222222] text-white' : 'text-[#737373] hover:text-white'
              }`}
              title="Table View"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-pressed={viewMode === 'cards'}
              className={`rounded-md p-1.5 ${
                viewMode === 'cards' ? 'bg-[#222222] text-white' : 'text-[#737373] hover:text-white'
              }`}
              title="Card View"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="space-y-3 rounded-xl border border-[#262626] bg-[#0E0E0E] p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_auto]">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#666666]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, roll no, enrollment, parent name, or archetype..."
              className="w-full rounded-lg border border-[#262626] bg-[#0A0A0A] py-2 pl-9 pr-3 text-sm text-[#F5F5F5] placeholder-[#525252] focus:border-[#525252] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="rounded-lg border border-[#262626] bg-[#0A0A0A] px-2.5 py-2 font-mono text-xs text-[#D4D4D4] focus:outline-none"
            >
              <option value="ALL">Any Subject</option>
              {SUBJECT_CODES.map((c) => (
                <option key={c} value={c}>
                  {SHORT_SUBJECT_NAMES[c]}
                </option>
              ))}
            </select>

            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value as GradeLetter | 'ALL')}
              className="rounded-lg border border-[#262626] bg-[#0A0A0A] px-2.5 py-2 font-mono text-xs text-[#D4D4D4] focus:outline-none"
            >
              <option value="ALL">Any Grade</option>
              {GRADE_ORDER.map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <ArrowDownUp className="h-3.5 w-3.5 text-[#737373]" />
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setSortAsc(true);
              }}
              className="rounded-lg border border-[#262626] bg-[#0A0A0A] px-2.5 py-2 font-mono text-xs text-[#D4D4D4] focus:outline-none"
            >
              <option value="spiRank">Sort: Sem III SPI Rank</option>
              <option value="cpiRank">Sort: Overall CPI Rank</option>
              <option value="delta">Sort: Comeback Delta (SPI − CPI)</option>
              <option value="rollNo">Sort: Roll Number</option>
              <option value="name">Sort: Name</option>
              {SUBJECT_CODES.map((c) => (
                <option key={c} value={c}>
                  Sort: {SHORT_SUBJECT_NAMES[c]} Grade
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick filter pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', `All (${batch.students.length})`],
              ['pass', `PASS (${batch.passedStudents.length})`],
              ['fail', `FAIL (${batch.failedStudents.length})`],
              ['9plus', `9.0+ SPI (${batch.ninePointerCount})`],
              ['8plus', '8.0+ SPI'],
              ['glowup', 'SPI > CPI Glow-Ups'],
            ] as [FilterMode, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterMode(id)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                filterMode === id
                  ? 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200'
                  : 'border-[#262626] bg-[#141414] text-[#888888] hover:text-[#E5E5E5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Note about 25223079 */}
      <div className="flex items-center justify-between rounded-lg border border-[#222222] bg-[#0E0E0E] px-4 py-2 font-mono text-[11px] text-[#737373]">
        <span>Showing {filtered.length} of 109 students (25223001–25223110)</span>
        <span>Roll 25223079 not published for Sem III on MIS portal</span>
      </div>

      {/* Table or Cards */}
      {viewMode === 'table' ? (
        <div
          ref={tableRef}
          className="discovery-table border border-[#262626] bg-[#0E0E0E]"
          role="region"
          aria-label="Student results table"
          tabIndex={0}
        >
          <table className="w-full border-separate border-spacing-0 text-left">
            <thead>
              <tr className="font-mono text-[10px] uppercase tracking-[0.1em]">
                <th scope="col" className="px-3 py-3 cursor-pointer hover:text-white" onClick={() => handleSort('spiRank')}>
                  Rank
                </th>
                <th scope="col" className="px-3 py-3 cursor-pointer hover:text-white" onClick={() => handleSort('rollNo')}>
                  Roll No
                </th>
                <th scope="col" className="px-3 py-3 cursor-pointer hover:text-white" onClick={() => handleSort('name')}>
                  Student
                </th>
                <th scope="col" className="px-3 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('spiRank')}>
                  SPI
                </th>
                <th scope="col" className="px-3 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('cpiRank')}>
                  CPI
                </th>
                <th scope="col" className="px-3 py-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('delta')}>
                  Δ
                </th>
                {SUBJECT_CODES.map((c) => (
                  <th
                    scope="col"
                    key={c}
                    onClick={() => handleSort(c)}
                    className="px-2 py-3 text-center cursor-pointer hover:text-white"
                    title={c}
                  >
                    {SHORT_SUBJECT_NAMES[c].split(' ')[0]}
                  </th>
                ))}
                <th scope="col" className="px-3 py-3 text-right">Compare</th>
              </tr>
            </thead>
            <tbody className="text-xs [&_tr+tr>td]:border-t [&_tr+tr>td]:border-[#1D1D1D]">
              {filtered.map((s) => {
                const inCompare = compareRolls.includes(s.rollNo);
                return (
                  <tr
                    key={s.rollNo}
                    onClick={() => onSelectStudent(s)}
                    className="cursor-pointer transition-colors hover:bg-[#151515]"
                  >
                    <td className="px-3 py-2.5 font-mono-num text-[#888888]">
                      {s.spiRank ? `#${s.spiRank}` : '—'}
                    </td>
                    <td className="px-3 py-2.5 font-mono-num text-[#A3A3A3]">{s.rollNo}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-[#F5F5F5]">{s.name}</div>
                      <div className="font-mono text-[10px] text-[#666666]">{s.archetype.title}</div>
                      <div className="mt-1">
                        <ViewResultButton student={s} onSelectStudent={onSelectStudent} />
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num font-bold">
                      {s.spi !== null ? (
                        <span className="text-[#F5F5F5]">{s.spi.toFixed(2)}</span>
                      ) : (
                        <span className="rounded border border-rose-500/30 bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">
                          FAIL
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-[#A3A3A3]">
                      {s.cpi !== null ? s.cpi.toFixed(2) : `${s.dueCredit} due`}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num">
                      {s.delta !== null ? (
                        <span className={s.delta >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                          {s.delta >= 0 ? '+' : ''}
                          {s.delta.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-[#525252]">—</span>
                      )}
                    </td>
                    {SUBJECT_CODES.map((c) => {
                      const sub = s.subjectMap[c];
                      return (
                        <td key={c} className="px-1.5 py-2.5 text-center">
                          {sub && (
                            <span
                              className={`inline-block w-6 rounded border py-0.5 font-mono text-[11px] font-semibold ${
                                GRADE_BADGE_CLASSES[sub.grade]
                              }`}
                            >
                              {sub.grade}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td
                      className="px-3 py-2.5 text-right"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCompare(s.rollNo);
                      }}
                    >
                      <button
                        type="button"
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] transition-colors ${
                          inCompare
                            ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                            : 'border-[#2A2A2A] bg-[#141414] text-[#888888] hover:border-[#454545] hover:text-white'
                        }`}
                      >
                        {inCompare ? <Check className="h-3 w-3" /> : <GitCompare className="h-3 w-3" />}
                        {inCompare ? 'Added' : 'Compare'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-px border border-[#262626] bg-[#262626] sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => {
            const inCompare = compareRolls.includes(s.rollNo);
            return (
              <div
                key={s.rollNo}
                onClick={() => onSelectStudent(s)}
                className="flex cursor-pointer flex-col justify-between bg-[#0E0E0E] p-5 transition-colors hover:bg-[#151515]"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#737373]">
                    <span>
                      {s.rollNo} · {s.spiRank ? `Rank #${s.spiRank}` : 'DUE'}
                    </span>
                    <span className={s.result === 'PASS' ? 'text-emerald-400' : 'text-rose-400'}>
                      {s.result}
                    </span>
                  </div>
                  <div className="mt-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#F5F5F5]">{s.name}</h3>
                      <div className="mt-0.5 font-mono text-[11px] text-indigo-300/80">
                        {s.archetype.title}
                      </div>
                    </div>
                    <ViewResultButton student={s} onSelectStudent={onSelectStudent} />
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {s.subjects.map((sub) => (
                      <span
                        key={sub.code}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                          GRADE_BADGE_CLASSES[sub.grade]
                        }`}
                        title={sub.name}
                      >
                        {SHORT_SUBJECT_NAMES[sub.code].split(' ')[0]}: {sub.grade}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#1F1F1F] pt-3">
                  <div className="font-mono-num text-xs">
                    <span className="text-[#737373]">SPI </span>
                    <span className="font-bold text-[#F5F5F5]">
                      {s.spi !== null ? s.spi.toFixed(2) : `${s.estimatedSpi.toFixed(2)}*`}
                    </span>
                    <span className="mx-2 text-[#404040]">|</span>
                    <span className="text-[#737373]">CPI </span>
                    <span className="text-[#D4D4D4]">{s.cpi !== null ? s.cpi.toFixed(2) : '—'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCompare(s.rollNo);
                    }}
                    className={`rounded border px-2 py-1 font-mono text-[10px] ${
                      inCompare
                        ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                        : 'border-[#2A2A2A] bg-[#141414] text-[#888888] hover:text-white'
                    }`}
                  >
                    {inCompare ? 'Selected' : '+ Compare'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ViewResultButton({
  student,
  onSelectStudent,
}: {
  student: EnrichedStudent;
  onSelectStudent: DirectoryViewProps['onSelectStudent'];
}) {
  return (
    <button
      type="button"
      aria-label={`View result for ${student.name}`}
      onClick={(event) => {
        event.stopPropagation();
        onSelectStudent(student);
      }}
      className="discovery-result inline-flex min-h-8 shrink-0 items-center gap-1 rounded border px-2 font-mono text-xs whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
    >
      View result <span aria-hidden="true">↗</span>
    </button>
  );
}
