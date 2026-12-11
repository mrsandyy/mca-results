import { useMemo } from 'react';
import {
  Check,
  Download,
  FlaskConical,
  GitCompare,
  Sparkles,
  X,
} from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent } from '../types';
import {
  downloadWrappedCardPng,
  GRADE_BADGE_CLASSES,
  SHORT_SUBJECT_NAMES,
} from '../utils/analytics';

interface StudentModalProps {
  student: EnrichedStudent | null;
  batch: BatchAnalytics;
  compareRolls: string[];
  onClose: () => void;
  onSelectStudent: (student: EnrichedStudent) => void;
  onToggleCompare: (rollNo: string) => void;
  onCompareWith: (rolls: string[]) => void;
  onOpenLab: (rollNo: string) => void;
}

export function StudentModal({
  student,
  batch,
  compareRolls,
  onClose,
  onSelectStudent,
  onToggleCompare,
  onCompareWith,
  onOpenLab,
}: StudentModalProps) {
  const rivals = useMemo(() => {
    if (!student || student.result !== 'PASS') return { above: null, below: null };
    const ordered = [...batch.passedStudents].sort(
      (a, b) => (b.spi! - a.spi!) || (b.cpi! - a.cpi!)
    );
    const idx = ordered.findIndex((s) => s.rollNo === student.rollNo);
    return {
      above: idx > 0 ? ordered[idx - 1] : null,
      below: idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : null,
    };
  }, [student, batch.passedStudents]);

  if (!student) return null;

  const inCompare = compareRolls.includes(student.rollNo);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-enter relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#2E2E2E] bg-[#0D0D0D] shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#222222] bg-[#0D0D0D]/90 px-5 py-3.5 backdrop-blur-md">
          <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#888888]">
            {student.rollNo} · ENR {student.enrollmentNo}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#737373] hover:bg-[#1A1A1A] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-7">
          {/* Identity & Archetype */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-indigo-300">
                <Sparkles className="h-3 w-3" />
                {student.archetype.title}
              </span>
              <h2 className="mt-2 text-2xl font-black tracking-tight text-[#F5F5F5] sm:text-3xl">
                {student.name}
              </h2>
              <p className="mt-1 font-mono text-xs text-[#737373]">
                S/O &amp; D/O {student.fatherName} &amp; {student.motherName}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadWrappedCardPng(student, batch)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#161616] px-3 py-1.5 font-mono text-xs text-[#F5F5F5] transition-colors hover:border-[#525252] hover:bg-[#222222]"
              >
                <Download className="h-3.5 w-3.5 text-emerald-400" />
                Wrapped PNG
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(student.rollNo)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                  inCompare
                    ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                    : 'border-[#2E2E2E] bg-[#161616] text-[#D4D4D4] hover:border-[#525252]'
                }`}
              >
                {inCompare ? <Check className="h-3.5 w-3.5" /> : <GitCompare className="h-3.5 w-3.5" />}
                {inCompare ? 'In Compare' : 'Compare'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenLab(student.rollNo);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2E2E2E] bg-[#161616] px-3 py-1.5 font-mono text-xs text-[#D4D4D4] hover:border-[#525252] hover:text-white"
              >
                <FlaskConical className="h-3.5 w-3.5 text-indigo-400" />
                Simulate
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-px border border-[#262626] bg-[#262626] sm:grid-cols-4">
            <div className="bg-[#111111] p-4">
              <div className="font-mono text-[10px] text-[#737373]">SEM III SPI</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-[#F5F5F5]">
                {student.spi !== null ? student.spi.toFixed(2) : `${student.estimatedSpi.toFixed(2)}*`}
              </div>
              <div className="font-mono text-[10px] text-[#666666]">
                {student.spi !== null
                  ? `Batch median ${batch.medianSpi.toFixed(2)}`
                  : 'Estimated (FAIL)'}
              </div>
            </div>
            <div className="bg-[#111111] p-4">
              <div className="font-mono text-[10px] text-[#737373]">OVERALL CPI</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-[#F5F5F5]">
                {student.cpi !== null ? student.cpi.toFixed(2) : '—'}
              </div>
              <div className="font-mono text-[10px] text-[#666666]">
                {student.cpiRank ? `CPI Rank #${student.cpiRank}` : `${student.dueCredit} due credits`}
              </div>
            </div>
            <div className="bg-[#111111] p-4">
              <div className="font-mono text-[10px] text-[#737373]">SPI RANK</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-indigo-300">
                {student.spiRank ? `#${student.spiRank}` : student.result}
              </div>
              <div className="font-mono text-[10px] text-[#666666]">
                {student.percentile ? `Top ${(100 - student.percentile + 1).toFixed(1)}%` : `${student.earnCredit}/${student.offerCredit} cr`}
              </div>
            </div>
            <div className="bg-[#111111] p-4">
              <div className="font-mono text-[10px] text-[#737373]">MOMENTUM</div>
              <div
                className={`mt-1 font-mono-num text-2xl font-bold ${
                  student.delta === null
                    ? 'text-rose-400'
                    : student.delta >= 0
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {student.delta !== null
                  ? `${student.delta >= 0 ? '+' : ''}${student.delta.toFixed(2)}`
                  : `${student.fCount} F`}
              </div>
              <div className="font-mono text-[10px] text-[#666666]">
                {student.oCount} O-grades · {student.earnCredit}/{student.offerCredit} cr
              </div>
            </div>
          </div>

          {/* Subject Breakdown vs Batch Avg */}
          <div>
            <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
              <span>COURSE SCORECARD VS BATCH AVERAGE</span>
              <span>7 SUBJECTS · {student.offerCredit} CREDITS</span>
            </div>

            <div className="divide-y divide-[#1D1D1D] border border-[#262626] bg-[#0A0A0A]">
              {student.subjects.map((sub) => {
                const stat = batch.subjectStats.find((s) => s.code === sub.code);
                const avg = stat?.avgGp ?? 0;
                const diff = Number((sub.gradePoint - avg).toFixed(2));
                const studentPct = (sub.gradePoint / 10) * 100;
                const avgPct = (avg / 10) * 100;

                return (
                  <div
                    key={sub.code}
                    className="grid grid-cols-1 items-center gap-3 px-4 py-3 sm:grid-cols-[1fr_180px_130px]"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#EDEDED]">{sub.name}</div>
                      <div className="font-mono text-[10px] text-[#666666]">
                        {sub.code} · {SHORT_SUBJECT_NAMES[sub.code]} · {sub.credits}/{sub.standardCredits} cr
                      </div>
                    </div>

                    {/* Visual comparison bar */}
                    <div className="relative h-3 w-full rounded bg-[#161616]">
                      <div
                        className={`h-full rounded ${
                          sub.grade === 'F' ? 'bg-rose-500/70' : 'bg-indigo-400/70'
                        }`}
                        style={{ width: `${studentPct}%` }}
                      />
                      <div
                        title={`Batch avg: ${avg.toFixed(2)}`}
                        className="absolute top-0 h-full w-0.5 bg-white/80"
                        style={{ left: `${avgPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <span
                        className={`font-mono text-[11px] ${
                          diff >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {diff >= 0 ? '+' : ''}
                        {diff.toFixed(2)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-xs font-bold ${
                          GRADE_BADGE_CLASSES[sub.grade]
                        }`}
                      >
                        {sub.grade} <span className="text-[10px] opacity-75">({sub.gradePoint})</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Nearest Rivals */}
          {(rivals.above || rivals.below) && (
            <div>
              <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                NEAREST RANK NEIGHBORS
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {rivals.above && (
                  <div className="flex items-center justify-between rounded-lg border border-[#242424] bg-[#111111] p-3">
                    <button
                      type="button"
                      onClick={() => onSelectStudent(rivals.above!)}
                      className="min-w-0 text-left"
                    >
                      <div className="font-mono text-[10px] text-emerald-400">
                        1 RANK ABOVE · #{rivals.above.spiRank}
                      </div>
                      <div className="truncate text-xs font-semibold text-[#F5F5F5] hover:underline">
                        {rivals.above.name}
                      </div>
                      <div className="font-mono text-[11px] text-[#737373]">
                        SPI {rivals.above.spi!.toFixed(2)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCompareWith([student.rollNo, rivals.above!.rollNo]);
                        onClose();
                      }}
                      className="ml-2 shrink-0 rounded border border-[#2E2E2E] bg-[#181818] px-2 py-1 font-mono text-[10px] text-[#D4D4D4] hover:text-white"
                    >
                      1v1
                    </button>
                  </div>
                )}

                {rivals.below && (
                  <div className="flex items-center justify-between rounded-lg border border-[#242424] bg-[#111111] p-3">
                    <button
                      type="button"
                      onClick={() => onSelectStudent(rivals.below!)}
                      className="min-w-0 text-left"
                    >
                      <div className="font-mono text-[10px] text-amber-400">
                        1 RANK BELOW · #{rivals.below.spiRank}
                      </div>
                      <div className="truncate text-xs font-semibold text-[#F5F5F5] hover:underline">
                        {rivals.below.name}
                      </div>
                      <div className="font-mono text-[11px] text-[#737373]">
                        SPI {rivals.below.spi!.toFixed(2)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCompareWith([student.rollNo, rivals.below!.rollNo]);
                        onClose();
                      }}
                      className="ml-2 shrink-0 rounded border border-[#2E2E2E] bg-[#181818] px-2 py-1 font-mono text-[10px] text-[#D4D4D4] hover:text-white"
                    >
                      1v1
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
