import { useMemo, useState } from 'react';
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

type FilterMode = 'all' | 'pass' | 'fail' | '9plus' | '8plus' | 'aboveCpi';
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
  const [viewMode, setViewMode] = useState<'table' | 'cards' | 'auto'>('auto');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = batch.students.filter((s) => {
      if (q) {
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.rollNo.includes(q) ||
          s.enrollmentNo.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filterMode === 'pass' && s.result !== 'PASS') return false;
      if (filterMode === 'fail' && s.result === 'PASS') return false;
      if (filterMode === '9plus' && (s.spi ?? 0) < 9.0) return false;
      if (filterMode === '8plus' && (s.spi ?? 0) < 8.0) return false;
      if (filterMode === 'aboveCpi' && (s.delta ?? -1) <= 0) return false;

      if (subjectFilter !== 'ALL' && !s.subjectMap[subjectFilter]) return false;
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-micro uppercase tracking-[0.12em] text-quiet">
            {batch.students.length} AVAILABLE RESULTS
          </span>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-ink">
            Discover results
          </h1>
          <p className="mt-2 max-w-prose text-sm text-copy">
            Search by name or roll number, then choose <strong>View result</strong> to see course grades, batch comparisons, and your Wrapped download.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportStudentsCsv(filtered)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 font-mono text-xs text-copy transition-colors hover:border-edge hover:bg-raised"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV ({filtered.length})
          </button>

          <div className="flex rounded-lg border border-line bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-md p-1.5 ${
                viewMode === 'table' || viewMode === 'auto' ? 'lg:bg-raised' : 'text-quiet hover:text-ink'
              }`}
              aria-label="Table view"
              aria-pressed={viewMode === 'table'}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`rounded-md p-1.5 ${
                viewMode === 'cards' ? 'bg-raised text-white' : 'text-quiet hover:text-white'
              }`}
              aria-label="Card view"
              aria-pressed={viewMode === 'cards'}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_auto_auto]">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-quiet" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              aria-label="Search results"
              placeholder="Name, roll or enrollment number"
              className="w-full rounded-lg border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder-quiet focus:border-edge focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by course"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="rounded-lg border border-line bg-canvas px-2.5 py-2 font-mono text-xs text-copy focus:outline-none"
            >
              <option value="ALL">Any Subject</option>
              {SUBJECT_CODES.map((c) => (
                <option key={c} value={c}>
                  {SHORT_SUBJECT_NAMES[c]}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by grade"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value as GradeLetter | 'ALL')}
              className="rounded-lg border border-line bg-canvas px-2.5 py-2 font-mono text-xs text-copy focus:outline-none"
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
            <ArrowDownUp className="h-3.5 w-3.5 text-quiet" />
            <select
              aria-label="Sort results"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setSortAsc(true);
              }}
              className="rounded-lg border border-line bg-canvas px-2.5 py-2 font-mono text-xs text-copy focus:outline-none"
            >
              <option value="spiRank">Sort: Sem III SPI Rank</option>
              <option value="cpiRank">Sort: Overall CPI Rank</option>
              <option value="delta">Sort: SPI minus CPI</option>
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
              ['aboveCpi', 'SPI above CPI'],
            ] as [FilterMode, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filterMode === id}
              onClick={() => setFilterMode(id)}
              className={`rounded-md border px-2.5 py-1 font-mono text-micro transition-colors ${
                filterMode === id
                  ? 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200'
                  : 'border-line bg-surface text-quiet hover:text-copy'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1 border-y border-line py-3 text-sm text-copy">
        <p role="status">Showing {filtered.length} of {batch.students.length} results</p>
        <p className="text-caption text-quiet">
          SPI is the semester score. CPI is the cumulative score. Both are out of 10.
          Ranks are among passing results and equal scores share a rank.
        </p>
      </div>

      {filtered.length === 0 && (
        <p className="border border-line bg-surface p-5 text-sm text-copy">No results match these filters.</p>
      )}

      {viewMode !== 'cards' && filtered.length > 0 && (
        <div className={`overflow-x-auto border border-line bg-surface ${viewMode === 'auto' ? 'hidden lg:block' : ''}`}>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line bg-surface font-mono text-micro uppercase tracking-[0.1em] text-quiet">
                {[
                  ['name', 'Student'],
                  ['rollNo', 'Roll number'],
                  ['spiRank', 'SPI / rank'],
                  ['cpiRank', 'CPI'],
                  ['delta', 'SPI − CPI'],
                  ...SUBJECT_CODES.map((code) => [code, SHORT_SUBJECT_NAMES[code]]),
                ].map(([field, label]) => (
                  <th key={field} scope="col" className="px-2 py-2">
                    <button type="button" onClick={() => handleSort(field)} className="min-h-8 text-left hover:text-ink">
                      {label}
                      {sortBy === field && <span aria-label={sortAsc ? 'default order' : 'reverse order'}>{sortAsc ? ' ↓' : ' ↑'}</span>}
                    </button>
                  </th>
                ))}
                <th className="px-3 py-3 text-right">Compare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-xs">
              {filtered.map((s) => {
                const inCompare = compareRolls.includes(s.rollNo);
                return (
                  <tr
                    key={s.rollNo}
                    onClick={() => onSelectStudent(s)}
                    className="cursor-pointer transition-colors hover:bg-raised"
                  >
                    <th scope="row" className="px-3 py-2.5 text-left">
                      <button
                        type="button"
                        aria-label={`View result for ${s.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectStudent(s);
                        }}
                        className="block text-left"
                      >
                        <span className="block font-semibold text-ink">{s.name}</span>
                        <span className="result-action block text-caption">View result ↗</span>
                      </button>
                    </th>
                    <td className="px-2 py-2.5 font-mono-num text-quiet">{s.rollNo}</td>
                    <td className="px-2 py-2.5 font-mono-num font-bold">
                      {s.spi === null ? (
                        <span className="text-rose-300">{s.result}</span>
                      ) : (
                        <>{s.spi.toFixed(2)} <span className="font-normal text-quiet">#{s.spiRank}</span></>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num text-quiet">
                      {s.cpi !== null ? s.cpi.toFixed(2) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-num">
                      {s.delta !== null ? (
                        <span className={s.delta >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                          {s.delta >= 0 ? '+' : ''}
                          {s.delta.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-quiet">—</span>
                      )}
                    </td>
                    {SUBJECT_CODES.map((c) => {
                      const sub = s.subjectMap[c];
                      return (
                        <td key={c} className="px-1.5 py-2.5 text-center">
                          {sub && (
                            <span
                              className={`inline-block w-6 rounded border py-0.5 font-mono text-micro font-semibold ${
                                GRADE_BADGE_CLASSES[sub.grade]
                              }`}
                            >
                              {sub.grade}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        aria-pressed={inCompare}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCompare(s.rollNo);
                        }}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-micro transition-colors ${
                          inCompare
                            ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                            : 'border-line bg-surface text-quiet hover:border-edge hover:text-white'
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
      )}
      {viewMode !== 'table' && filtered.length > 0 && (
        <div className={`grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3 ${viewMode === 'auto' ? 'lg:hidden' : ''}`}>
          {filtered.map((s) => {
            const inCompare = compareRolls.includes(s.rollNo);
            return (
              <div
                key={s.rollNo}
                onClick={() => onSelectStudent(s)}
                className="flex cursor-pointer flex-col justify-between bg-surface p-5 transition-colors hover:bg-raised"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-micro text-quiet">
                    <span>
                      {s.rollNo} · {s.spiRank ? `SPI rank #${s.spiRank}` : `${s.dueCredit} credits due`}
                    </span>
                    <span className={s.result === 'PASS' ? 'text-emerald-400' : 'text-rose-400'}>
                      {s.result}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-ink">
                    <button
                      type="button"
                      aria-label={`View result for ${s.name}`}
                      className="block w-full text-left"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectStudent(s);
                      }}
                    >
                      {s.name}
                      <span className="result-action mt-1 block text-sm">View result ↗</span>
                    </button>
                  </h2>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {s.subjects.map((sub) => (
                      <span
                        key={sub.code}
                        className={`rounded border px-1.5 py-0.5 font-mono text-micro ${
                          GRADE_BADGE_CLASSES[sub.grade]
                        }`}
                        title={sub.name}
                      >
                        {SHORT_SUBJECT_NAMES[sub.code]}: {sub.grade}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-line pt-3">
                  <div className="font-mono-num text-xs">
                    <span className="text-quiet">SPI </span>
                    <span className="font-bold text-ink">
                      {s.spi !== null ? s.spi.toFixed(2) : '—'}
                    </span>
                    <span className="mx-2 text-quiet">|</span>
                    <span className="text-quiet">CPI </span>
                    <span className="text-copy">{s.cpi !== null ? s.cpi.toFixed(2) : '—'}</span>
                  </div>
                  <button
                    type="button"
                    aria-pressed={inCompare}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCompare(s.rollNo);
                    }}
                    className={`rounded border px-2 py-1 font-mono text-micro ${
                      inCompare
                        ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                        : 'border-line bg-surface text-quiet hover:text-white'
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
