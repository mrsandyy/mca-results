import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Flame,
  GitCompare,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent, ResultsMeta, SubjectStat } from '../types';
import { GRADE_BAR_COLORS, GRADE_ORDER } from '../utils/analytics';
import type { ActiveTab } from './Navbar';

interface RecapViewProps {
  meta: ResultsMeta;
  batch: BatchAnalytics;
  onSelectStudent: (student: EnrichedStudent) => void;
  onNavigate: (tab: ActiveTab) => void;
  onComparePair: (rolls: string[]) => void;
}

const ACCENT_TEXT: Record<string, string> = {
  emerald: 'text-emerald-400',
  sky: 'text-sky-400',
  indigo: 'text-indigo-400',
  amber: 'text-amber-400',
  rose: 'text-rose-400',
};

function getTileStyle(student: EnrichedStudent | undefined): string {
  if (!student) {
    return 'border-dashed border-[#2E2E2E] bg-[#0C0C0C] text-[#404040] cursor-not-allowed';
  }
  if (student.result !== 'PASS') {
    return 'border-rose-500/35 bg-rose-500/12 text-rose-300 hover:bg-rose-500/25';
  }
  const spi = student.spi ?? 0;
  if (spi >= 9.5) return 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/35';
  if (spi >= 9.0) return 'border-sky-400/40 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30';
  if (spi >= 8.0) return 'border-indigo-400/35 bg-indigo-500/16 text-indigo-200 hover:bg-indigo-500/28';
  if (spi >= 7.0) return 'border-[#333333] bg-[#191919] text-[#D4D4D4] hover:bg-[#242424]';
  return 'border-amber-500/30 bg-amber-500/12 text-amber-200 hover:bg-amber-500/22';
}

export function RecapView({
  meta,
  batch,
  onSelectStudent,
  onNavigate,
  onComparePair,
}: RecapViewProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [selectedBucketIdx, setSelectedBucketIdx] = useState<number>(
    batch.spiBuckets.findIndex((b) => b.label === '7.5–8.0')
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

  const all110Rolls = useMemo(() => {
    const start = Number(meta.rollRange.start);
    const end = Number(meta.rollRange.end);
    const list: string[] = [];
    for (let r = start; r <= end; r++) list.push(String(r));
    return list;
  }, [meta.rollRange]);

  const maxBucketCount = Math.max(...batch.spiBuckets.map((b) => b.students.length), 1);
  const selectedBucket = batch.spiBuckets[selectedBucketIdx] ?? batch.spiBuckets[0];

  const hardestSubject = [...batch.subjectStats].sort((a, b) => a.avgGp - b.avgGp)[0];
  const easiestSubject = [...batch.subjectStats].sort((a, b) => b.avgGp - a.avgGp)[0];

  const hoveredTileStudent = hoveredTileRoll ? studentByRoll.get(hoveredTileRoll) : undefined;

  return (
    <div className="space-y-16 pb-20">
      {/* HERO SECTION */}
      <section className="relative pt-10 sm:pt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#737373]">
              RECAP · {meta.examination} · DECLARED {meta.declarationDate}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#262626] bg-[#111111] px-3 py-1 font-mono text-[11px] text-[#A3A3A3]">
              <Sparkles className="h-3 w-3 text-indigo-400" />
              {batch.students.length} / {meta.rollRange.expectedCount} STUDENTS ANALYZED
            </span>
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <h1 className="font-sans text-[52px] font-black uppercase leading-[0.9] tracking-[-0.04em] text-[#F5F5F5] sm:text-[76px]">
                MCA III
                <br />
                BATCH RECAP.
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#A3A3A3] sm:text-base">
                Every grade, rank, comeback, and subject breakdown across the NIT Raipur MCA III
                Semester cohort ({meta.rollRange.start}–{meta.rollRange.end}). Look up your card,
                compare head-to-head, or simulate what-if grades.
              </p>
            </div>

            {/* Instant Lookup Box */}
            <div className="relative rounded-xl border border-[#262626] bg-[#111111]/90 p-4 shadow-[0_16px_50px_rgba(0,0,0,0.6)]">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                <span>Instant Result Lookup</span>
                <span>Roll or Name</span>
              </div>
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#666666]" />
                <input
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && heroMatches.length > 0) {
                      onSelectStudent(heroMatches[0]);
                    }
                  }}
                  placeholder="Try 25223068 or HARPREET..."
                  className="w-full rounded-lg border border-[#2A2A2A] bg-[#0A0A0A] py-2.5 pl-9 pr-3 font-mono text-xs text-[#F5F5F5] placeholder-[#525252] focus:border-[#525252] focus:outline-none"
                />
              </div>

              {heroMatches.length > 0 ? (
                <div className="mt-2 divide-y divide-[#1F1F1F] overflow-hidden rounded-lg border border-[#262626] bg-[#0A0A0A]">
                  {heroMatches.map((s) => (
                    <button
                      key={s.rollNo}
                      type="button"
                      onClick={() => onSelectStudent(s)}
                      className="flex w-full items-center justify-between px-3 py-2 text-left transition-colors hover:bg-[#161616]"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] text-[#737373]">{s.rollNo}</span>
                        <span className="ml-2 truncate text-xs font-medium text-[#EDEDED]">
                          {s.name}
                        </span>
                      </div>
                      <span className="ml-2 shrink-0 font-mono text-xs text-emerald-400">
                        {s.spi !== null ? s.spi.toFixed(2) : 'FAIL'}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('directory')}
                    className="rounded-md border border-[#262626] bg-[#161616] px-2.5 py-1 text-[11px] text-[#D4D4D4] transition-colors hover:border-[#404040] hover:text-white"
                  >
                    Browse All 109 →
                  </button>
                  <button
                    type="button"
                    onClick={() => onComparePair(['25223068', '25223041'])}
                    className="inline-flex items-center gap-1 rounded-md border border-[#262626] bg-[#161616] px-2.5 py-1 text-[11px] text-[#D4D4D4] transition-colors hover:border-[#404040] hover:text-white"
                  >
                    <GitCompare className="h-3 w-3 text-indigo-400" />
                    #1 SPI vs #1 CPI
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 h-px w-full bg-[#262626]" />

          {/* KPI BENTO GRID */}
          <div className="mt-8 grid grid-cols-2 gap-px border border-[#262626] bg-[#262626] sm:grid-cols-3 lg:grid-cols-6">
            {[
              {
                label: 'PASS RATE',
                value: `${batch.passRate}%`,
                sub: `${batch.passedStudents.length} PASS · ${batch.failedStudents.length} FAIL`,
              },
              {
                label: 'MEDIAN SPI',
                value: batch.medianSpi.toFixed(2),
                sub: `Mean ${batch.meanSpi.toFixed(2)}`,
              },
              {
                label: 'PEAK SPI',
                value: batch.maxSpi.toFixed(2),
                sub: 'PRASHANT · 25223068',
              },
              {
                label: 'PEAK CPI',
                value: batch.maxCpi.toFixed(2),
                sub: 'HARPREET · 25223041',
              },
              {
                label: '9-POINTERS',
                value: String(batch.ninePointerCount),
                sub: `${batch.totalOGrades} total O-grades`,
              },
              {
                label: 'CREDITS EARNED',
                value: batch.totalCreditsEarned.toLocaleString(),
                sub: `${meta.missingRolls[0]} missing`,
              },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-[#0E0E0E] p-5 transition-colors hover:bg-[#141414]">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                  {kpi.label}
                </div>
                <div className="mt-2 font-mono-num text-2xl font-bold tracking-tight text-[#F5F5F5] sm:text-3xl">
                  {kpi.value}
                </div>
                <div className="mt-1 truncate font-mono text-[11px] text-[#666666]">{kpi.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SUPERLATIVES / BATCH WRAPPED */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
              BATCH WRAPPED · SUPERLATIVES
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#F5F5F5]">
              Standout Performers & Stories
            </h2>
          </div>
          <span className="hidden font-mono text-[11px] text-[#666666] sm:inline">
            Click any card to open scorecard
          </span>
        </div>

        <div className="grid grid-cols-1 gap-px border border-[#262626] bg-[#262626] sm:grid-cols-2 lg:grid-cols-4">
          {batch.awards.map((award) => (
            <button
              key={award.id}
              type="button"
              onClick={() => onSelectStudent(award.student)}
              className="group flex flex-col justify-between bg-[#0E0E0E] p-6 text-left transition-all duration-300 hover:bg-[#161616]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                    {award.tag}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#525252] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F5F5F5]" />
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className={`font-mono-num text-3xl font-extrabold ${ACCENT_TEXT[award.accent]}`}>
                    {award.metric}
                  </span>
                  <span className="font-mono text-[11px] text-[#666666]">{award.metricLabel}</span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-[#EDEDED]">{award.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#888888]">{award.description}</p>
              </div>

              <div className="mt-5 border-t border-[#1F1F1F] pt-3">
                <div className="truncate text-xs font-semibold text-[#F5F5F5]">
                  {award.student.name}
                </div>
                <div className="font-mono text-[11px] text-[#666666]">
                  {award.student.rollNo} · {award.student.oCount} O-grades
                </div>
              </div>
            </button>
          ))}

          {/* 8th tile: Boss Fight summary */}
          <div className="flex flex-col justify-between bg-[#0E0E0E] p-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-rose-400/80">
                  SEMESTER BOSS FIGHT
                </span>
                <Flame className="h-4 w-4 text-rose-400" />
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-mono-num text-3xl font-extrabold text-rose-400">
                  {hardestSubject.avgGp.toFixed(2)}
                </span>
                <span className="font-mono text-[11px] text-[#666666]">Batch Avg GP</span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-[#EDEDED]">{hardestSubject.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#888888]">
                Lowest average grade point, fewest O-grades ({hardestSubject.oCount}), and{' '}
                {hardestSubject.fCount} of all 9 backlogs this term.
              </p>
            </div>
            <div className="mt-5 border-t border-[#1F1F1F] pt-3 font-mono text-[11px] text-[#666666]">
              Contrast: {easiestSubject.shortName} averaged {easiestSubject.avgGp.toFixed(2)}
            </div>
          </div>
        </div>
      </section>

      {/* DISTRIBUTION & SCATTER CHARTS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-px border border-[#262626] bg-[#262626] lg:grid-cols-2">
          {/* SPI Histogram */}
          <div className="bg-[#0E0E0E] p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                  INTERACTIVE HISTOGRAM
                </span>
                <h3 className="mt-1 text-lg font-bold text-[#F5F5F5]">SPI Distribution Curve</h3>
                <p className="mt-0.5 text-xs text-[#737373]">
                  Click any bar to inspect students inside that SPI bracket.
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#888888]">
                n = {batch.passedStudents.length} PASS
              </span>
            </div>

            <div className="mt-6 grid h-48 grid-cols-9 items-end gap-2 border-b border-[#262626] pb-3">
              {batch.spiBuckets.map((bucket, idx) => {
                const heightPct = Math.max(8, (bucket.students.length / maxBucketCount) * 100);
                const selected = idx === selectedBucketIdx;
                return (
                  <button
                    key={bucket.label}
                    type="button"
                    onClick={() => setSelectedBucketIdx(idx)}
                    className="group flex h-full flex-col items-center justify-end gap-1.5"
                  >
                    <span className="font-mono text-[11px] text-[#A3A3A3] group-hover:text-white">
                      {bucket.students.length}
                    </span>
                    <div
                      className={`w-full rounded-t transition-all duration-300 ${
                        selected
                          ? 'bg-indigo-400 shadow-[0_0_20px_rgba(129,140,248,0.35)]'
                          : 'bg-[#2A2A2A] group-hover:bg-[#454545]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-9 gap-2 text-center font-mono text-[10px] text-[#666666]">
              {batch.spiBuckets.map((bucket, idx) => (
                <span
                  key={bucket.label}
                  className={idx === selectedBucketIdx ? 'font-semibold text-indigo-300' : ''}
                >
                  {bucket.label}
                </span>
              ))}
            </div>

            {/* Selected Bucket Drawer */}
            <div className="mt-5 rounded-lg border border-[#222222] bg-[#0A0A0A] p-3">
              <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                <span className="text-indigo-300">
                  Bracket {selectedBucket.label} ({selectedBucket.students.length} students)
                </span>
                <span className="text-[#666666]">Click student to view</span>
              </div>
              <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                {selectedBucket.students.map((s) => (
                  <button
                    key={s.rollNo}
                    type="button"
                    onClick={() => onSelectStudent(s)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#262626] bg-[#141414] px-2 py-1 text-[11px] text-[#E5E5E5] transition-colors hover:border-[#454545] hover:bg-[#1D1D1D]"
                  >
                    <span className="font-mono text-[#737373]">{s.rollNo.slice(-3)}</span>
                    <span className="truncate max-w-[140px]">{s.name.split(' ')[0]}</span>
                    <span className="font-mono text-emerald-400">{s.spi!.toFixed(2)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* SPI vs CPI Scatter Plot */}
          <div className="bg-[#0E0E0E] p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                  MOMENTUM SCATTER
                </span>
                <h3 className="mt-1 text-lg font-bold text-[#F5F5F5]">Sem III SPI vs Overall CPI</h3>
                <p className="mt-0.5 text-xs text-[#737373]">
                  Dots above the diagonal improved over their prior CPI trend.
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-[10px] text-[#888888]">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  SPI &gt; CPI
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  SPI &lt; CPI
                </span>
              </div>
            </div>

            <div className="relative mt-4">
              <svg viewBox="0 0 420 260" className="w-full overflow-visible">
                {/* Gridlines for 6, 7, 8, 9, 10 */}
                {[6, 7, 8, 9, 10].map((v) => {
                  const x = 40 + ((v - 5.5) / 4.5) * 355;
                  const y = 230 - ((v - 5.5) / 4.5) * 210;
                  return (
                    <g key={v}>
                      <line x1={x} y1={20} x2={x} y2={230} stroke="#1F1F1F" strokeWidth="1" />
                      <line x1={40} y1={y} x2={395} y2={y} stroke="#1F1F1F" strokeWidth="1" />
                      <text x={x} y={246} textAnchor="middle" fill="#666666" fontSize="10" fontFamily="JetBrains Mono">
                        {v}
                      </text>
                      <text x={30} y={y + 3} textAnchor="end" fill="#666666" fontSize="10" fontFamily="JetBrains Mono">
                        {v}
                      </text>
                    </g>
                  );
                })}
                {/* Axis labels */}
                <text x={220} y={258} textAnchor="middle" fill="#737373" fontSize="9" fontFamily="JetBrains Mono">
                  OVERALL CPI →
                </text>
                <text
                  x={12}
                  y={125}
                  textAnchor="middle"
                  fill="#737373"
                  fontSize="9"
                  fontFamily="JetBrains Mono"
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
                  stroke="#404040"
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
                      fill={isUp ? '#34d399' : '#fbbf24'}
                      fillOpacity={active ? 1 : 0.78}
                      stroke={active ? '#ffffff' : '#0A0A0A'}
                      strokeWidth={active ? 1.5 : 0.8}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setHoveredDot(s)}
                      onMouseLeave={() => setHoveredDot(null)}
                      onClick={() => onSelectStudent(s)}
                    />
                  );
                })}
              </svg>

              {/* Hover status readout */}
              <div className="mt-2 flex h-9 items-center justify-between rounded-lg border border-[#222222] bg-[#0A0A0A] px-3 font-mono text-[11px]">
                {hoveredDot ? (
                  <>
                    <span className="truncate text-[#F5F5F5]">
                      {hoveredDot.rollNo} · {hoveredDot.name}
                    </span>
                    <span className="ml-2 shrink-0 text-[#A3A3A3]">
                      SPI {hoveredDot.spi!.toFixed(2)} · CPI {hoveredDot.cpi!.toFixed(2)}{' '}
                      <span className={(hoveredDot.delta ?? 0) >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                        ({(hoveredDot.delta ?? 0) >= 0 ? '+' : ''}
                        {hoveredDot.delta!.toFixed(2)})
                      </span>
                    </span>
                  </>
                ) : (
                  <span className="text-[#666666]">
                    Hover any point to inspect student momentum · Click to open card
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SUBJECT DIFFICULTY & GRADE BREAKDOWN */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
              COURSE TELEMETRY · 7 SUBJECTS
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#F5F5F5]">
              Subject Difficulty & Grade Distribution
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
            {GRADE_ORDER.map((g) => (
              <span key={g} className="flex items-center gap-1.5 text-[#A3A3A3]">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: GRADE_BAR_COLORS[g] }}
                />
                {g}
              </span>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#222222] border border-[#262626] bg-[#0E0E0E]">
          {[...batch.subjectStats]
            .sort((a, b) => a.avgGp - b.avgGp)
            .map((sub) => {
              const isOpen = expandedSubject?.code === sub.code;
              return (
                <div key={sub.code} className="p-4 sm:p-5">
                  <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[270px_1fr_240px]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[#666666]">{sub.code}</span>
                        <span className="rounded border border-[#262626] bg-[#161616] px-1.5 py-0.5 font-mono text-[10px] text-[#A3A3A3]">
                          {sub.credits} CR
                        </span>
                        {sub.code === hardestSubject.code && (
                          <span className="rounded border border-rose-500/30 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
                            HARDEST
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#F5F5F5]">{sub.name}</div>
                    </div>

                    {/* Stacked proportional grade bar */}
                    <div>
                      <div className="flex h-6 w-full overflow-hidden rounded border border-[#262626] bg-[#141414]">
                        {GRADE_ORDER.map((g) => {
                          const count = sub.gradeCounts[g];
                          if (!count) return null;
                          const pct = (count / batch.students.length) * 100;
                          return (
                            <div
                              key={g}
                              title={`${g}: ${count} students (${pct.toFixed(1)}%)`}
                              style={{
                                width: `${pct}%`,
                                backgroundColor: GRADE_BAR_COLORS[g],
                              }}
                              className="flex items-center justify-center font-mono text-[10px] font-bold text-[#0A0A0A] transition-opacity hover:opacity-85"
                            >
                              {pct >= 7 ? `${g}:${count}` : ''}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Metrics + toggle O-list */}
                    <div className="flex items-center justify-between gap-4 lg:justify-end">
                      <div className="text-right">
                        <div className="font-mono-num text-sm font-bold text-[#F5F5F5]">
                          {sub.avgGp.toFixed(2)}{' '}
                          <span className="text-[11px] font-normal text-[#737373]">avg GP</span>
                        </div>
                        <div className="font-mono text-[11px] text-[#737373]">
                          {sub.oCount} O · {sub.fCount} F · {sub.passRate}% pass
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExpandedSubject(isOpen ? null : sub)}
                        className="shrink-0 rounded-md border border-[#262626] bg-[#141414] px-2.5 py-1.5 font-mono text-[11px] text-[#D4D4D4] hover:border-[#454545] hover:text-white"
                      >
                        {isOpen ? 'Hide O-list' : `O-Toppers (${sub.oCount})`}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-4 rounded-lg border border-[#222222] bg-[#0A0A0A] p-3">
                      <div className="mb-2 flex items-center gap-2 font-mono text-[11px] text-emerald-400">
                        <Award className="h-3.5 w-3.5" />
                        Students who scored O (10 GP) in {sub.name}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {sub.topStudents.map((s) => (
                          <button
                            key={s.rollNo}
                            type="button"
                            onClick={() => onSelectStudent(s)}
                            className="inline-flex items-center gap-1.5 rounded border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-200 hover:bg-emerald-500/20"
                          >
                            <span className="font-mono text-[10px] text-emerald-400/80">
                              {s.rollNo.slice(-3)}
                            </span>
                            <span>{s.name}</span>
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
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
              COHORT MAP · {meta.rollRange.start}–{meta.rollRange.end}
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#F5F5F5]">
              All 110 Roll Numbers at a Glance
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#A3A3A3]">
            <span className="rounded border border-emerald-400/50 bg-emerald-500/25 px-2 py-0.5 text-emerald-200">
              9.5+
            </span>
            <span className="rounded border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 text-sky-200">
              9.0+
            </span>
            <span className="rounded border border-indigo-400/35 bg-indigo-500/16 px-2 py-0.5 text-indigo-200">
              8.0+
            </span>
            <span className="rounded border border-[#333333] bg-[#191919] px-2 py-0.5 text-[#D4D4D4]">
              7.0+
            </span>
            <span className="rounded border border-amber-500/30 bg-amber-500/12 px-2 py-0.5 text-amber-200">
              &lt;7.0
            </span>
            <span className="rounded border border-rose-500/35 bg-rose-500/12 px-2 py-0.5 text-rose-300">
              FAIL
            </span>
            <span className="rounded border border-dashed border-[#2E2E2E] bg-[#0C0C0C] px-2 py-0.5 text-[#525252]">
              N/A
            </span>
          </div>
        </div>

        <div className="border border-[#262626] bg-[#0E0E0E] p-4 sm:p-6">
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 lg:grid-cols-11">
            {all110Rolls.map((roll) => {
              const s = studentByRoll.get(roll);
              return (
                <button
                  key={roll}
                  type="button"
                  disabled={!s}
                  onMouseEnter={() => setHoveredTileRoll(roll)}
                  onMouseLeave={() => setHoveredTileRoll(null)}
                  onClick={() => s && onSelectStudent(s)}
                  className={`flex flex-col items-center justify-center rounded border py-2 font-mono transition-all duration-150 ${getTileStyle(
                    s
                  )}`}
                >
                  <span className="text-[11px] font-semibold">{roll.slice(-3)}</span>
                  <span className="text-[9px] opacity-80">
                    {!s ? 'N/A' : s.spi !== null ? s.spi.toFixed(2) : 'FAIL'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#222222] bg-[#0A0A0A] px-3 py-2 font-mono text-xs">
            {hoveredTileRoll ? (
              hoveredTileStudent ? (
                <>
                  <span className="text-[#F5F5F5]">
                    {hoveredTileStudent.rollNo} · {hoveredTileStudent.name}
                  </span>
                  <span className="text-[#A3A3A3]">
                    {hoveredTileStudent.spi !== null
                      ? `SPI ${hoveredDot ? '' : ''}${hoveredTileStudent.spi.toFixed(2)} · Rank #${
                          hoveredTileStudent.spiRank
                        } · CPI ${hoveredTileStudent.cpi!.toFixed(2)}`
                      : `FAIL · ${hoveredTileStudent.dueCredit} Due Credits`}
                  </span>
                </>
              ) : (
                <span className="text-[#737373]">
                  {hoveredTileRoll} · No Sem III result published on MIS portal
                </span>
              )
            ) : (
              <span className="flex items-center gap-2 text-[#666666]">
                <TrendingUp className="h-3.5 w-3.5" />
                Hover any roll tile for details · Click to open full scorecard
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
