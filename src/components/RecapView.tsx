import { useMemo, useState } from 'react';
import {
  Search,
  TrendingUp,
} from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent, ResultsMeta, SubjectStat } from '../types';
import { GRADE_BAR_COLORS, GRADE_ORDER, GRADE_POINTS } from '../utils/analytics';
import { DeveloperCredit } from './DeveloperCredit';
import type { ActiveTab } from './Navbar';

interface RecapViewProps {
  meta: ResultsMeta;
  batch: BatchAnalytics;
  onSelectStudent: (student: EnrichedStudent) => void;
  onNavigate: (tab: ActiveTab) => void;
}

function getTileStyle(student: EnrichedStudent | undefined): string {
  if (!student) {
    return 'border-dashed border-line bg-canvas text-quiet cursor-not-allowed';
  }
  if (student.result !== 'PASS') {
    return 'border-rose-500/35 bg-rose-500/12 text-rose-300 hover:bg-rose-500/25';
  }
  const spi = student.spi ?? 0;
  if (spi >= 9.5) return 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/35';
  if (spi >= 9.0) return 'border-sky-400/40 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30';
  if (spi >= 8.0) return 'border-indigo-400/35 bg-indigo-500/16 text-indigo-200 hover:bg-indigo-500/28';
  if (spi >= 7.0) return 'border-edge bg-raised text-copy hover:bg-raised';
  return 'border-amber-500/30 bg-amber-500/12 text-amber-200 hover:bg-amber-500/22';
}

export function RecapView({
  meta,
  batch,
  onSelectStudent,
  onNavigate,
}: RecapViewProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [selectedBucketIdx, setSelectedBucketIdx] = useState<number>(
    batch.spiBuckets.reduce((largest, bucket, index, buckets) =>
      bucket.students.length > buckets[largest].students.length ? index : largest, 0)
  );
  const [hoveredDot, setHoveredDot] = useState<EnrichedStudent | null>(null);
  const [expandedSubject, setExpandedSubject] = useState<SubjectStat | null>(null);
  const [hoveredTileRoll, setHoveredTileRoll] = useState<string | null>(null);

  const heroMatches = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (!q) return [];
    return batch.students
      .filter((s) => s.name.toLowerCase().includes(q) || s.rollNo.includes(q))
      .slice(0, 6);
  }, [heroQuery, batch.students]);

  const studentByRoll = useMemo(() => {
    const map = new Map<string, EnrichedStudent>();
    for (const s of batch.students) map.set(s.rollNo, s);
    return map;
  }, [batch.students]);

  const allRolls = useMemo(() => {
    const start = Number(meta.rollRange.start);
    const end = Number(meta.rollRange.end);
    const list: string[] = [];
    for (let r = start; r <= end; r++) list.push(String(r));
    return list;
  }, [meta.rollRange]);

  const maxBucketCount = Math.max(...batch.spiBuckets.map((b) => b.students.length), 1);
  const selectedBucket = batch.spiBuckets[selectedBucketIdx] ?? batch.spiBuckets[0];

  const lowestMeanSubject = [...batch.subjectStats].sort((a, b) => a.avgGp - b.avgGp)[0];
  const highestMeanSubject = [...batch.subjectStats].sort((a, b) => b.avgGp - a.avgGp)[0];

  const hoveredTileStudent = hoveredTileRoll ? studentByRoll.get(hoveredTileRoll) : undefined;

  return (
    <div className="space-y-section pb-section">
      <section id="overview" aria-labelledby="overview-title" className="mx-auto max-w-7xl px-4 pt-section sm:px-6">
        <div className="grid items-end gap-8 md:grid-cols-[1.3fr_1fr] lg:gap-16">
          <div>
            <p className="font-mono text-caption tracking-wide text-accent">
              AUTUMN 2026 · NIT RAIPUR
            </p>
            <h1 id="overview-title" className="mt-4 text-display leading-none font-black tracking-tighter">
              MCA results<br /><span className="text-3xl font-bold tracking-tight text-copy sm:text-4xl lg:text-5xl">Semester III</span>
            </h1>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-copy">
              Look up your grades, see how they compare with the batch, and download your personal Wrapped.
            </p>
          </div>

          <div className="border-l-2 border-accent bg-surface p-4 sm:p-6">
            <label htmlFor="recap-lookup" className="text-xl font-bold text-ink">Find your result</label>
            <div className="relative mt-3">
              <Search aria-hidden className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-quiet" />
              <input
                id="recap-lookup"
                type="search"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && heroMatches[0]) onSelectStudent(heroMatches[0]);
                }}
                placeholder="Name or roll number"
                className="min-h-tap w-full border border-edge bg-canvas py-2 pr-3 pl-9 text-sm text-ink placeholder-quiet"
              />
            </div>
            {heroMatches.length > 0 && (
              <ul aria-label="Matching results" className="mt-2 divide-y divide-line border border-line bg-canvas">
                {heroMatches.map((s) => (
                  <li key={s.rollNo}>
                    <button
                      type="button"
                      onClick={() => onSelectStudent(s)}
                      className="flex min-h-tap w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-raised"
                    >
                      <span className="min-w-0 text-sm font-semibold">
                        {s.name}
                        <span className="block font-mono text-micro text-quiet">{s.rollNo}</span>
                      </span>
                      <span className="result-action shrink-0 text-caption">View result ↗</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {heroQuery.trim() && !heroMatches.length && (
              <p role="status" className="mt-2 text-sm text-quiet">No matching result. Check the name or roll number.</p>
            )}
            <button type="button" onClick={() => onNavigate('directory')} className="result-action mt-2 min-h-tap text-sm font-semibold">
              Browse Discovery →
            </button>
          </div>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
          {[
            {
              label: 'Pass rate',
              value: `${batch.passRate}%`,
              sub: `${batch.passedStudents.length} of ${batch.students.length} results`,
            },
            {
              label: 'Median semester SPI',
              value: batch.medianSpi.toFixed(2),
              sub: 'Middle score among passing results',
            },
            {
              label: 'SPI of 9.00 or higher',
              value: String(batch.ninePointerCount),
              sub: `Of ${batch.passedStudents.length} published SPI scores`,
            },
            {
              label: 'Results available',
              value: `${batch.students.length}/${meta.rollRange.expectedCount}`,
              sub: `${meta.missingRolls.length} roll missing from this dataset`,
            },
          ].map((kpi) => (
            <div key={kpi.label} className="flex flex-col bg-surface p-3 sm:p-5">
              <dt className="text-caption font-semibold text-copy">{kpi.label}</dt>
              <dd className="mt-2 font-mono-num text-2xl font-bold tracking-tight text-ink sm:text-3xl">{kpi.value}</dd>
              <dd className="mt-1 text-caption text-quiet">{kpi.sub}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-quiet">
          SPI measures this semester. CPI is cumulative through Semester III. Both are reported on a 10-point scale.
        </p>
      </section>

      <section id="batch-wrapped" aria-labelledby="wrapped-title" className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="wrapped-title" className="text-3xl font-bold tracking-tight text-ink">Batch Wrapped</h2>
            <p className="mt-1 text-sm text-copy">The highest reported scores and the most O grades this semester.</p>
          </div>
          <DeveloperCredit />
        </div>

        <div className="divide-y divide-line border-y border-line">
          {batch.awards.map((award) => (
            <article key={award.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_1.2fr] sm:gap-6 sm:py-5">
              <div className="flex items-baseline gap-4">
                <span className="min-w-20 font-mono-num text-3xl font-bold text-accent">{award.metric}</span>
                <div>
                  <h3 className="text-base font-bold">{award.title}</h3>
                  <p className="text-caption text-quiet">{award.description}</p>
                </div>
              </div>
              <ul className="space-y-1">
                {award.students.map((student) => (
                  <li key={student.rollNo}>
                    <button
                      type="button"
                      onClick={() => onSelectStudent(student)}
                      className="flex min-h-tap w-full items-center justify-between gap-3 border border-line bg-surface px-3 py-2 text-left hover:bg-raised"
                    >
                      <span className="text-sm font-semibold">{student.name}</span>
                      <span className="result-action shrink-0 text-caption">View result ↗</span>
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* DISTRIBUTION & SCATTER CHARTS */}
      <section id="distribution" className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-px border border-line bg-line lg:grid-cols-2">
          <div className="min-w-0 bg-surface p-4 sm:p-6">
            <h2 className="text-xl font-bold text-ink">Where semester scores landed</h2>
            <p className="mt-1 text-sm text-quiet">
              {batch.passedStudents.length} results have a published SPI. Select a range to view those results.
            </p>

            <div className="mt-5 grid grid-cols-6 gap-2" role="group" aria-label="Semester SPI ranges">
              {batch.spiBuckets.map((bucket, idx) => {
                const selected = idx === selectedBucketIdx;
                return (
                  <button
                    key={bucket.label}
                    type="button"
                    aria-pressed={selected}
                    aria-label={`${bucket.label} SPI, ${bucket.students.length} results`}
                    onClick={() => setSelectedBucketIdx(idx)}
                    className="group min-w-0 text-center"
                  >
                    <span className="flex h-28 flex-col justify-end border-b border-edge">
                      <span className="font-mono text-caption text-copy">{bucket.students.length}</span>
                      <span
                        className={`w-full ${selected ? 'bg-accent' : 'bg-edge group-hover:bg-quiet'}`}
                        style={{ height: `${(bucket.students.length / maxBucketCount) * 80}%` }}
                      />
                    </span>
                    <span className={`mt-1 block font-mono text-micro ${selected ? 'font-bold text-accent' : 'text-quiet'}`}>
                      {bucket.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-caption text-quiet">Ranges include the lower bound and end before the next range. The last range includes 10.00.</p>

            <div className="mt-4 border border-line bg-canvas p-3">
              <p className="text-sm font-semibold" role="status">
                {selectedBucket.label} SPI · {selectedBucket.students.length} results
              </p>
              <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto pr-1">
                {selectedBucket.students.map((s) => (
                  <li key={s.rollNo}>
                    <button
                      type="button"
                      onClick={() => onSelectStudent(s)}
                      className="flex min-h-tap w-full items-center justify-between gap-2 px-2 text-left text-caption hover:bg-raised"
                    >
                      <span className="font-semibold">{s.name}</span>
                      <span className="result-action shrink-0">{s.spi!.toFixed(2)} · View ↗</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* SPI vs CPI Scatter Plot */}
          <div className="min-w-0 bg-surface p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-ink">Semester SPI vs cumulative CPI</h2>
                <p className="mt-1 text-sm text-quiet">
                  Each dot is a result. Above the line, the semester score is higher than the cumulative score, which includes this semester.
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-micro text-quiet">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  SPI ≥ CPI
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  SPI &lt; CPI
                </span>
              </div>
            </div>

            <div className="relative mt-4">
              <svg viewBox="0 0 420 270" aria-label="Semester SPI versus cumulative CPI. All results are also available in Discovery." className="w-full overflow-visible">
                {/* Gridlines for 6, 7, 8, 9, 10 */}
                {[6, 7, 8, 9, 10].map((v) => {
                  const x = 40 + ((v - 5.5) / 4.5) * 355;
                  const y = 230 - ((v - 5.5) / 4.5) * 210;
                  return (
                    <g key={v}>
                      <line x1={x} y1={20} x2={x} y2={230} stroke="var(--color-line)" strokeWidth="1" />
                      <line x1={40} y1={y} x2={395} y2={y} stroke="var(--color-line)" strokeWidth="1" />
                      <text x={x} y={246} textAnchor="middle" fill="var(--color-copy)" fontSize="13" fontFamily="var(--font-mono)">
                        {v}
                      </text>
                      <text x={30} y={y + 3} textAnchor="end" fill="var(--color-copy)" fontSize="13" fontFamily="var(--font-mono)">
                        {v}
                      </text>
                    </g>
                  );
                })}
                {/* Axis labels */}
                <text x={220} y={265} textAnchor="middle" fill="var(--color-copy)" fontSize="12" fontFamily="var(--font-mono)">
                  OVERALL CPI →
                </text>
                <text
                  x={12}
                  y={125}
                  textAnchor="middle"
                  fill="var(--color-copy)"
                  fontSize="12"
                  fontFamily="var(--font-mono)"
                  transform="rotate(-90 12 125)"
                >
                  SEM III SPI →
                </text>

                {/* Diagonal reference line SPI = CPI */}
                <line
                  x1={40}
                  y1={230}
                  x2={395}
                  y2={20}
                  stroke="var(--color-edge)"
                  strokeDasharray="4 4"
                  strokeWidth="1.2"
                />

                {/* Scatter dots */}
                {batch.passedStudents.map((s) => {
                  const cx = 40 + ((s.cpi! - 5.5) / 4.5) * 355;
                  const cy = 230 - ((s.spi! - 5.5) / 4.5) * 210;
                  const isUp = (s.delta ?? 0) >= 0;
                  const active = hoveredDot?.rollNo === s.rollNo;
                  return (
                    <circle
                      key={s.rollNo}
                      cx={cx}
                      cy={cy}
                      r={active ? 6 : 3.6}
                      fill={isUp ? 'var(--color-emerald-400)' : 'var(--color-amber-400)'}
                      fillOpacity={active ? 1 : 0.78}
                      stroke={active ? 'var(--color-ink)' : 'var(--color-canvas)'}
                      strokeWidth={active ? 1.5 : 0.8}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setHoveredDot(s)}
                      onMouseLeave={() => setHoveredDot(null)}
                      onClick={() => onSelectStudent(s)}
                    >
                      <title>{s.name} · SPI {s.spi} · CPI {s.cpi}</title>
                    </circle>
                  );
                })}
              </svg>

              {/* Hover status readout */}
              <div className="mt-2 flex min-h-tap flex-wrap items-center gap-x-2 border border-line bg-canvas px-3 py-2 font-mono text-micro">
                {hoveredDot ? (
                  <>
                    <span className="truncate text-ink">
                      {hoveredDot.rollNo} · {hoveredDot.name}
                    </span>
                    <span className="text-quiet">
                      SPI {hoveredDot.spi!.toFixed(2)} · CPI {hoveredDot.cpi!.toFixed(2)}{' '}
                      <span className={(hoveredDot.delta ?? 0) >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                        ({(hoveredDot.delta ?? 0) >= 0 ? '+' : ''}
                        {hoveredDot.delta!.toFixed(2)})
                      </span>
                    </span>
                  </>
                ) : (
                  <span className="text-quiet">
                    Select a dot to view the result.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SUBJECT DIFFICULTY & GRADE BREAKDOWN */}
      <section id="subjects" className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              Grades by course
            </h2>
            <p className="mt-1 max-w-prose text-sm text-copy">
              {lowestMeanSubject.name} had the lowest average ({lowestMeanSubject.avgGp.toFixed(2)}/10), and
              {' '}{highestMeanSubject.name} had the highest ({highestMeanSubject.avgGp.toFixed(2)}/10).
              Averages include every available grade for the course, including F.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-micro">
            {GRADE_ORDER.map((g) => (
              <span key={g} className="flex items-center gap-1.5 text-quiet">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: GRADE_BAR_COLORS[g] }}
                />
                {g} = {GRADE_POINTS[g]}
              </span>
            ))}
          </div>
        </div>

        <div className="divide-y divide-line border border-line bg-surface">
          {[...batch.subjectStats]
            .sort((a, b) => a.avgGp - b.avgGp)
            .map((sub) => {
              const isOpen = expandedSubject?.code === sub.code;
              return (
                <div key={sub.code} className="p-4 sm:p-5">
                  <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[270px_1fr_240px]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-micro text-quiet">{sub.code}</span>
                        <span className="rounded border border-line bg-raised px-1.5 py-0.5 font-mono text-micro text-quiet">
                          {sub.credits} CR
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-ink">{sub.name}</div>
                    </div>

                    {/* Stacked proportional grade bar */}
                    <div>
                      <div className="flex h-6 w-full overflow-hidden rounded border border-line bg-surface">
                        {GRADE_ORDER.map((g) => {
                          const count = sub.gradeCounts[g];
                          if (!count) return null;
                          const pct = (count / sub.entryCount) * 100;
                          return (
                            <div
                              key={g}
                              title={`${g}: ${count} students (${pct.toFixed(1)}%)`}
                              style={{
                                width: `${pct}%`,
                                backgroundColor: GRADE_BAR_COLORS[g],
                              }}
                              className="flex items-center justify-center font-mono text-micro font-bold text-canvas transition-opacity hover:opacity-85"
                            >
                              {pct >= 7 ? `${g}:${count}` : ''}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Metrics + toggle O-list */}
                    <div className="flex items-center justify-between gap-4 lg:justify-end">
                      <div className="text-left lg:text-right">
                        <div className="font-mono-num text-sm font-bold text-ink">
                          {sub.avgGp.toFixed(2)}{' '}
                          <span className="text-micro font-normal text-quiet">avg / 10</span>
                        </div>
                        <div className="font-mono text-micro text-quiet">
                          {sub.fCount} F out of {sub.entryCount} grades
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedSubject(isOpen ? null : sub)}
                        className="shrink-0 rounded-md border border-line bg-surface px-2.5 py-1.5 font-mono text-micro text-copy hover:border-edge hover:text-white"
                      >
                        {isOpen ? 'Hide breakdown' : 'Grade breakdown'}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-4 rounded-lg border border-line bg-canvas p-3">
                      <dl className="mb-3 grid grid-cols-7 gap-1 text-center font-mono text-caption">
                        {GRADE_ORDER.map((grade) => (
                          <div key={grade}>
                            <dt className="text-quiet">{grade}</dt>
                            <dd className="font-semibold text-ink">{sub.gradeCounts[grade]}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mb-2 text-caption text-quiet">Results with an O grade in this course</p>
                      <div className="flex flex-wrap gap-1.5">
                        {sub.topStudents.map((s) => (
                          <button
                            key={s.rollNo}
                            type="button"
                            onClick={() => onSelectStudent(s)}
                            className="inline-flex items-center gap-1.5 rounded border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-200 hover:bg-emerald-500/20"
                          >
                            <span className="font-mono text-micro text-emerald-400/80">
                              {s.rollNo.slice(-3)}
                            </span>
                            <span>{s.name}</span><span aria-hidden="true">↗</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </section>

      {/* 1-110 ROLL NUMBER MATRIX */}
      <section id="roll-map" className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-micro uppercase tracking-[0.12em] text-quiet">
              COHORT MAP · {meta.rollRange.start}–{meta.rollRange.end}
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              Results by roll number
            </h2>
            <p className="mt-1 text-sm text-copy">Select the last three digits of a roll number to view its result.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-micro text-quiet">
            <span className="rounded border border-emerald-400/50 bg-emerald-500/25 px-2 py-0.5 text-emerald-200">
              9.5+
            </span>
            <span className="rounded border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 text-sky-200">
              9.00–9.49
            </span>
            <span className="rounded border border-indigo-400/35 bg-indigo-500/16 px-2 py-0.5 text-indigo-200">
              8.00–8.99
            </span>
            <span className="rounded border border-edge bg-raised px-2 py-0.5 text-copy">
              7.00–7.99
            </span>
            <span className="rounded border border-amber-500/30 bg-amber-500/12 px-2 py-0.5 text-amber-200">
              &lt;7.0
            </span>
            <span className="rounded border border-rose-500/35 bg-rose-500/12 px-2 py-0.5 text-rose-300">
              FAIL
            </span>
            <span className="rounded border border-dashed border-line bg-canvas px-2 py-0.5 text-quiet">
              N/A
            </span>
          </div>
        </div>

        <div className="border border-line bg-surface p-4 sm:p-6">
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 lg:grid-cols-11">
            {allRolls.map((roll) => {
              const s = studentByRoll.get(roll);
              return (
                <button
                  key={roll}
                  type="button"
                  disabled={!s}
                  aria-label={s ? `View result for ${roll}, ${s.name}` : `${roll}, result unavailable`}
                  onMouseEnter={() => setHoveredTileRoll(roll)}
                  onMouseLeave={() => setHoveredTileRoll(null)}
                  onClick={() => s && onSelectStudent(s)}
                  className={`flex min-h-tap flex-col items-center justify-center border py-2 font-mono transition-all duration-150 ${getTileStyle(
                    s
                  )}`}
                >
                  <span className="text-micro font-semibold">{roll.slice(-3)}</span>
                  <span className="text-micro opacity-80">
                    {!s ? 'N/A' : s.spi !== null ? s.spi.toFixed(2) : 'FAIL'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-xs">
            {hoveredTileRoll ? (
              hoveredTileStudent ? (
                <>
                  <span className="text-ink">
                    {hoveredTileStudent.rollNo} · {hoveredTileStudent.name}
                  </span>
                  <span className="text-quiet">
                    {hoveredTileStudent.spi !== null
                      ? `SPI ${hoveredTileStudent.spi.toFixed(2)} · Rank #${
                          hoveredTileStudent.spiRank
                        } · CPI ${hoveredTileStudent.cpi!.toFixed(2)}`
                      : `FAIL · ${hoveredTileStudent.dueCredit} Due Credits`}
                  </span>
                </>
              ) : (
                <span className="text-quiet">
                  {hoveredTileRoll} · Result unavailable in this dataset
                </span>
              )
            ) : (
              <span className="flex items-center gap-2 text-quiet">
                <TrendingUp className="h-3.5 w-3.5" />
                N/A means the result is missing from this dataset.
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
