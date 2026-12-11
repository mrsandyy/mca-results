import { useMemo, useState } from 'react';
import { Calculator, RotateCcw, Sparkles } from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent, GradeLetter } from '../types';
import {
  GRADE_BADGE_CLASSES,
  GRADE_BAR_COLORS,
  GRADE_ORDER,
  GRADE_POINTS,
  SHORT_SUBJECT_NAMES,
  SUBJECT_CODES,
} from '../utils/analytics';

export const DEFAULT_SIMULATOR_ROLL = '25223082';

interface LabToolsViewProps {
  batch: BatchAnalytics;
  initialStudentRoll?: string;
  onSelectStudent: (student: EnrichedStudent) => void;
}

export function LabToolsView({
  batch,
  initialStudentRoll,
  onSelectStudent,
}: LabToolsViewProps) {
  const [selectedRoll, setSelectedRoll] = useState<string>(
    initialStudentRoll || DEFAULT_SIMULATOR_ROLL
  );
  const [simOverrides, setSimOverrides] = useState<Record<string, GradeLetter>>({});

  const baseStudent = useMemo(
    () => batch.students.find((s) => s.rollNo === selectedRoll) ?? batch.students[0],
    [batch.students, selectedRoll]
  );

  const simGrades = useMemo(() => {
    const merged: Record<string, GradeLetter> = {};
    for (const sub of baseStudent.subjects) {
      merged[sub.code] = simOverrides[sub.code] ?? sub.grade;
    }
    return merged;
  }, [baseStudent, simOverrides]);

  const handleChangeStudent = (rollNo: string) => {
    setSelectedRoll(rollNo);
    setSimOverrides({});
  };

  // Live SPI & Rank simulation
  const simResult = useMemo(() => {
    let weighted = 0;
    let totalCredits = 0;
    let hasFail = false;
    for (const sub of baseStudent.subjects) {
      const grade = simGrades[sub.code] ?? sub.grade;
      const gp = GRADE_POINTS[grade];
      if (grade === 'F') hasFail = true;
      weighted += gp * sub.standardCredits;
      totalCredits += sub.standardCredits;
    }
    const simSpi = Number((weighted / Math.max(1, totalCredits)).toFixed(2));
    const currentBaseline = baseStudent.spi ?? baseStudent.estimatedSpi;
    const spiDelta = Number((simSpi - currentBaseline).toFixed(2));

    // Hypothetical rank among PASS students
    const otherPassed = batch.passedStudents.filter((s) => s.rollNo !== baseStudent.rollNo);
    const betterCount = otherPassed.filter((s) => (s.spi ?? 0) > simSpi).length;
    const hypotheticalRank = hasFail ? null : betterCount + 1;

    return { simSpi, spiDelta, hasFail, hypotheticalRank };
  }, [baseStudent, simGrades, batch.passedStudents]);

  // Next-Sem CPI Predictor
  const [targetCpi, setTargetCpi] = useState<number>(8.5);
  const currentCpi = baseStudent.cpi;
  // 3 semesters (~72 credits) + Sem 4 (~24 credits) = 96 credits
  const neededSem4Spi = currentCpi === null ? null : Number(((targetCpi * 96 - currentCpi * 72) / 24).toFixed(2));

  const totalGradeCells = Object.values(batch.gradeTotals).reduce((a, b) => a + b, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
          INTERACTIVE LAB · SIMULATORS & DEEP ANALYTICS
        </span>
        <h2 className="mt-1 text-3xl font-black tracking-tight text-[#F5F5F5]">
          Grade simulator
        </h2>
      </div>

      {/* SECTION 1: WHAT-IF SPI & TARGET CPI SIMULATOR */}
      <section className="grid grid-cols-1 gap-px border border-[#262626] bg-[#262626] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <div className="bg-[#0E0E0E] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-indigo-300">
                WHAT-IF SIMULATOR
              </span>
              <h2 className="mt-1 text-xl font-bold text-[#F5F5F5]">
                Objection / Re-Eval & Backlog Simulator
              </h2>
            </div>

            <div className="flex min-w-0 max-w-full items-center gap-2">
              <select
                value={baseStudent.rollNo}
                aria-label="Student to simulate"
                onChange={(e) => handleChangeStudent(e.target.value)}
                className="min-w-0 rounded-lg border border-[#262626] bg-[#0A0A0A] px-3 py-1.5 font-mono text-xs text-[#EDEDED]"
              >
                {batch.students.map((s) => (
                  <option key={s.rollNo} value={s.rollNo}>
                    {s.rollNo} — {s.name} ({s.spi !== null ? s.spi.toFixed(2) : 'FAIL'})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setSimOverrides({})}
                aria-label="Reset to actual grades"
                className="rounded-lg border border-[#262626] bg-[#141414] p-1.5 text-[#A3A3A3] hover:text-white"
                title="Reset to actual grades"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 divide-y divide-[#1D1D1D] border border-[#222222] bg-[#0A0A0A]">
            {baseStudent.subjects.map((sub) => {
              const currentGrade = simGrades[sub.code] ?? sub.grade;
              const changed = currentGrade !== sub.grade;
              return (
                <div
                  key={sub.code}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#EDEDED]">{sub.name}</div>
                    <div className="font-mono text-[10px] text-[#666666]">
                      {sub.code} · {sub.standardCredits} credits · Actual:{' '}
                      <span className="text-[#A3A3A3]">{sub.grade}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1" role="group" aria-label={'Simulated grade for ' + sub.name}>
                    {GRADE_ORDER.map((g) => {
                      const active = currentGrade === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSimOverrides((prev) => ({ ...prev, [sub.code]: g }))}
                          className={`h-7 w-7 rounded border font-mono text-xs font-semibold transition-all ${
                            active
                              ? `${GRADE_BADGE_CLASSES[g]} ring-1 ring-white/40`
                              : 'border-[#222222] bg-[#121212] text-[#666666] hover:border-[#3A3A3A] hover:text-[#D4D4D4]'
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                    {changed && (
                      <span className="ml-2 font-mono text-[10px] text-indigo-300">MODIFIED</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live output panel */}
        <div className="flex flex-col justify-between bg-[#0E0E0E] p-6">
          <div className="space-y-6">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
                SIMULATED OUTPUT
              </span>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#242424] bg-[#0A0A0A] p-4">
                  <div className="font-mono text-[10px] text-[#737373]">SIMULATED SPI</div>
                  <div className="mt-1 font-mono-num text-3xl font-extrabold text-[#F5F5F5]">
                    {simResult.simSpi.toFixed(2)}
                  </div>
                  <div
                    className={`mt-1 font-mono text-xs ${
                      simResult.spiDelta > 0
                        ? 'text-emerald-400'
                        : simResult.spiDelta < 0
                        ? 'text-rose-400'
                        : 'text-[#666666]'
                    }`}
                  >
                    {simResult.spiDelta >= 0 ? '+' : ''}
                    {simResult.spiDelta.toFixed(2)} vs {baseStudent.spi === null ? 'estimated SPI' : 'actual'}
                  </div>
                </div>

                <div className="rounded-lg border border-[#242424] bg-[#0A0A0A] p-4">
                  <div className="font-mono text-[10px] text-[#737373]">NEW BATCH RANK</div>
                  <div className="mt-1 font-mono-num text-3xl font-extrabold text-indigo-300">
                    {simResult.hypotheticalRank ? `#${simResult.hypotheticalRank}` : 'FAIL'}
                  </div>
                  <div className="mt-1 font-mono text-xs text-[#666666]">
                    {simResult.hasFail
                      ? 'Clear F grades to pass'
                      : baseStudent.spiRank
                      ? `Actual: #${baseStudent.spiRank}`
                      : 'All clear!'}
                  </div>
                </div>
              </div>
            </div>

            {/* Sem 4 Target CPI Calculator */}
            <div className="border-t border-[#222222] pt-5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-400">
                <Calculator className="h-3.5 w-3.5" />
                SEM IV TARGET CPI PREDICTOR
              </div>
              <p className="mt-1 text-xs text-[#888888]">
                Assuming ~72 credits across Sem I–III and 24 credits in Sem IV:
              </p>

              <div className="mt-4">
                <div className="flex items-center justify-between font-mono text-xs">
                  <label htmlFor="target-cpi" className="text-[#A3A3A3]">Target Overall CPI</label>
                  <span className="font-bold text-[#F5F5F5]">{targetCpi.toFixed(2)}</span>
                </div>
                <input
                  id="target-cpi"
                  type="range"
                  min={6.0}
                  max={9.8}
                  step={0.05}
                  value={targetCpi}
                  disabled={currentCpi === null}
                  onChange={(e) => setTargetCpi(Number(e.target.value))}
                  className="mt-2 w-full accent-indigo-400"
                />
              </div>

              <div className="mt-4 rounded-lg border border-[#242424] bg-[#0A0A0A] p-3 font-mono text-xs">
                {currentCpi === null || neededSem4Spi === null ? (
                  <p className="text-[#A3A3A3]">This projection requires a published CPI.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#A3A3A3]">Current CPI: {currentCpi.toFixed(2)}</span>
                      <span className={neededSem4Spi > 10 ? 'font-bold text-rose-400' : 'font-bold text-indigo-300'}>
                        Need Sem IV SPI: {Math.max(0, neededSem4Spi).toFixed(2)}
                      </span>
                    </div>
                    {neededSem4Spi > 10 && (
                      <p className="mt-1 text-[11px] text-rose-400">This target requires an SPI above 10.00.</p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectStudent(baseStudent)}
            className="mt-6 w-full rounded-lg border border-[#2A2A2A] bg-[#141414] py-2 font-mono text-xs text-[#E5E5E5] hover:border-[#454545] hover:text-white"
          >
            Open {baseStudent.name.split(' ')[0]}’s Full Scorecard →
          </button>
        </div>
      </section>

      {/* SECTION 2: CORRELATION MATRIX & ROLL BLOCK MYTHBUSTER */}
      <section className="grid grid-cols-1 gap-px border border-[#262626] bg-[#262626] lg:grid-cols-2">
        {/* Correlation Heatmap */}
        <div className="bg-[#0E0E0E] p-6">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
            PEARSON CORRELATION (r)
          </span>
          <h2 className="mt-1 text-lg font-bold text-[#F5F5F5]">
            Which Subjects Move Together?
          </h2>
          <p className="mt-0.5 text-xs text-[#737373]">
            Higher r (brighter indigo) means students who ace one tend to ace the other.
          </p>

          <div className="mt-5 overflow-x-auto" tabIndex={0} aria-label="Scrollable course correlation table">
            <table className="w-full border-collapse font-mono text-[10px]">
              <thead>
                <tr>
                  <th className="p-1.5 text-left text-[#666666]" />
                  {SUBJECT_CODES.map((c) => (
                    <th key={c} className="p-1.5 text-center text-[#A3A3A3]">
                      {SHORT_SUBJECT_NAMES[c].split(' ')[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SUBJECT_CODES.map((c1) => (
                  <tr key={c1}>
                    <td className="p-1.5 pr-2 text-left text-[#A3A3A3]">
                      {SHORT_SUBJECT_NAMES[c1]}
                    </td>
                    {SUBJECT_CODES.map((c2) => {
                      const r = batch.correlations[c1]?.[c2] ?? 0;
                      const isDiag = c1 === c2;
                      const alpha = isDiag ? 0.12 : Math.max(0.05, Math.abs(r) * 0.65);
                      return (
                        <td
                          key={c2}
                          title={`${SHORT_SUBJECT_NAMES[c1]} vs ${SHORT_SUBJECT_NAMES[c2]}: r = ${r}`}
                          style={{
                            backgroundColor: isDiag
                              ? 'rgba(255,255,255,0.06)'
                              : `rgba(129, 140, 248, ${alpha})`,
                          }}
                          className="border border-[#161616] p-2 text-center text-[#F5F5F5]"
                        >
                          {isDiag ? '1.0' : r.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Roll Block Mythbuster + Grade Totals */}
        <div className="flex flex-col justify-between bg-[#0E0E0E] p-6">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
              ROLL BLOCK MYTHBUSTER
            </span>
            <h2 className="mt-1 text-lg font-bold text-[#F5F5F5]">
              Does Roll Position Affect Performance?
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {batch.rollBlocks.map((b) => (
                <div
                  key={b.label}
                  className="rounded-lg border border-[#242424] bg-[#0A0A0A] p-3.5"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#737373]">
                    <span>{b.label}</span>
                    <span>{b.range}</span>
                  </div>
                  <div className="mt-1.5 font-mono-num text-2xl font-bold text-[#F5F5F5]">
                    {b.avgSpi.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-[#737373]">avg SPI</span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[#888888]">
                    {b.passRate}% pass · {b.oCount} O-grades
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-[#222222] pt-5">
            <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-indigo-400" />
                ALL {totalGradeCells} SUBJECT GRADES ISSUED
              </span>
              <span>109 × 7 COURSES</span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {GRADE_ORDER.map((g) => {
                const count = batch.gradeTotals[g];
                const pct = ((count / Math.max(1, totalGradeCells)) * 100).toFixed(1);
                return (
                  <div
                    key={g}
                    className="rounded-lg border border-[#242424] bg-[#0A0A0A] p-2.5 text-center"
                  >
                    <div
                      className="font-mono text-sm font-bold"
                      style={{ color: GRADE_BAR_COLORS[g] }}
                    >
                      {g}
                    </div>
                    <div className="mt-1 font-mono-num text-sm font-semibold text-[#F5F5F5]">
                      {count}
                    </div>
                    <div className="font-mono text-[10px] text-[#666666]">{pct}%</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
