import { useMemo, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent, GradeLetter } from '../types';
import {
  GRADE_BADGE_CLASSES,
  GRADE_BAR_COLORS,
  GRADE_ORDER,
  GRADE_POINTS,
  SHORT_SUBJECT_NAMES,
  SUBJECT_CODES,
} from '../utils/analytics';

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
    initialStudentRoll ?? batch.students[0].rollNo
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
  const neededSem4Spi = useMemo(() => {
    if (currentCpi === null) return null;
    const req = (targetCpi * 96 - currentCpi * 72) / 24;
    return Number(req.toFixed(2));
  }, [targetCpi, currentCpi]);

  const totalGradeCells = Object.values(batch.gradeTotals).reduce((a, b) => a + b, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
      <div>
        <span className="font-mono text-micro uppercase tracking-[0.12em] text-quiet">
          WHAT-IF GRADES AND BATCH PATTERNS
        </span>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-ink">
          Result lab
        </h1>
      </div>

      {/* SECTION 1: WHAT-IF SPI & TARGET CPI SIMULATOR */}
      <section className="grid grid-cols-1 gap-px border border-line bg-line lg:grid-cols-[1.3fr_0.7fr]">
        <div className="min-w-0 bg-surface p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="font-mono text-micro uppercase tracking-[0.12em] text-indigo-300">
                WHAT-IF SIMULATOR
              </span>
              <h2 className="mt-1 text-xl font-bold text-ink">
                Simulate a grade change
              </h2>
            </div>

            <div className="flex min-w-0 max-w-full items-center gap-2">
              <select
                aria-label="Select a result to simulate"
                value={baseStudent.rollNo}
                onChange={(e) => handleChangeStudent(e.target.value)}
                className="min-h-tap min-w-0 border border-line bg-canvas px-3 py-1.5 font-mono text-xs text-ink"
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
                className="grid size-tap shrink-0 place-items-center border border-line bg-surface text-quiet hover:text-ink"
                aria-label="Reset to actual grades"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 divide-y divide-line border border-line bg-canvas">
            {baseStudent.subjects.map((sub) => {
              const currentGrade = simGrades[sub.code] ?? sub.grade;
              const changed = currentGrade !== sub.grade;
              return (
                <div
                  key={sub.code}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-ink">{sub.name}</div>
                    <div className="font-mono text-micro text-quiet">
                      {sub.code} · {sub.standardCredits} credits · Actual:{' '}
                      <span className="text-quiet">{sub.grade}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`Simulate ${sub.name} grade`}>
                    {GRADE_ORDER.map((g) => {
                      const active = currentGrade === g;
                      return (
                        <button
                          key={g}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSimOverrides((prev) => ({ ...prev, [sub.code]: g }))}
                          className={`size-8 rounded border font-mono text-xs font-semibold transition-all ${
                            active
                              ? `${GRADE_BADGE_CLASSES[g]} ring-1 ring-white/40`
                              : 'border-line bg-surface text-quiet hover:border-edge hover:text-copy'
                          }`}
                        >
                          {g}
                        </button>
                      );
                    })}
                    {changed && (
                      <span className="ml-2 font-mono text-micro text-indigo-300">MODIFIED</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live output panel */}
        <div className="flex min-w-0 flex-col justify-between bg-surface p-4 sm:p-6">
          <div className="space-y-6">
            <div>
              <span className="font-mono text-micro uppercase tracking-[0.12em] text-quiet">
                SIMULATED OUTPUT
              </span>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-line bg-canvas p-4">
                  <div className="font-mono text-micro text-quiet">SIMULATED SPI</div>
                  <div className="mt-1 font-mono-num text-3xl font-extrabold text-ink">
                    {simResult.simSpi.toFixed(2)}
                  </div>
                  <div
                    className={`mt-1 font-mono text-xs ${
                      simResult.spiDelta > 0
                        ? 'text-emerald-400'
                        : simResult.spiDelta < 0
                        ? 'text-rose-400'
                        : 'text-quiet'
                    }`}
                  >
                    {simResult.spiDelta >= 0 ? '+' : ''}
                    {simResult.spiDelta.toFixed(2)} {baseStudent.spi === null ? 'vs grade-based estimate' : 'vs published SPI'}
                  </div>
                </div>

                <div className="rounded-lg border border-line bg-canvas p-4">
                  <div className="font-mono text-micro text-quiet">SIMULATED RANK</div>
                  <div className="mt-1 font-mono-num text-3xl font-extrabold text-indigo-300">
                    {simResult.hypotheticalRank ? `#${simResult.hypotheticalRank}` : 'FAIL'}
                  </div>
                  <div className="mt-1 font-mono text-xs text-quiet">
                    {simResult.hasFail
                      ? 'Clear F grades to pass'
                      : baseStudent.spiRank
                      ? `Actual: #${baseStudent.spiRank}`
                      : 'Among current passing results'}
                  </div>
                </div>
              </div>
            </div>

            {/* Sem 4 Target CPI Calculator */}
            <div className="border-t border-line pt-5">
              <div className="flex items-center gap-2 font-mono text-micro uppercase tracking-[0.12em] text-emerald-400">
                <Calculator className="h-3.5 w-3.5" />
                SEM IV TARGET CPI PREDICTOR
              </div>
              <p className="mt-1 text-sm text-quiet">
                Estimate based on 72 credits through Semester III and 24 credits in Semester IV.
              </p>
              {currentCpi !== null && neededSem4Spi !== null ? (
                <>
                  <label className="mt-4 block font-mono text-caption text-copy">
                    Target CPI <strong className="text-ink">{targetCpi.toFixed(2)}</strong>
                    <input
                      type="range"
                      min={6.0}
                      max={9.8}
                      step={0.05}
                      value={targetCpi}
                      onChange={(event) => setTargetCpi(Number(event.target.value))}
                      className="mt-2 w-full accent-accent"
                    />
                  </label>
                  <div className="mt-3 border border-line bg-canvas p-3 text-sm">
                    <p className="text-quiet">Current CPI {currentCpi.toFixed(2)}</p>
                    <p className="mt-1 font-semibold text-ink">
                      {neededSem4Spi > 10
                        ? `Target needs ${neededSem4Spi.toFixed(2)} SPI, above the 10.00 maximum.`
                        : neededSem4Spi < 5
                          ? 'Any passing Semester IV SPI reaches this target under these assumptions.'
                          : `Semester IV SPI needed: ${neededSem4Spi.toFixed(2)}`}
                    </p>
                  </div>
                </>
              ) : (
                <p className="mt-3 text-sm text-ink">A published CPI is needed to calculate a target.</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectStudent(baseStudent)}
            className="mt-6 w-full rounded-lg border border-line bg-surface py-2 font-mono text-xs text-copy hover:border-edge hover:text-white"
          >
            View {baseStudent.name.split(' ')[0]}’s result ↗
          </button>
        </div>
      </section>

      {/* SECTION 2: CORRELATION MATRIX & ROLL BLOCK MYTHBUSTER */}
      <section className="grid grid-cols-1 gap-px border border-line bg-line lg:grid-cols-2">
        {/* Correlation Heatmap */}
        <div className="min-w-0 bg-surface p-4 sm:p-6">
          <span className="font-mono text-micro uppercase tracking-[0.12em] text-quiet">
            PEARSON CORRELATION (r)
          </span>
          <h2 className="mt-1 text-lg font-bold text-ink">
            Which Subjects Move Together?
          </h2>
          <p className="mt-0.5 text-xs text-quiet">
            Values closer to +1 mean grades tend to rise together. Values near 0 mean little linear relationship, and values near −1 mean grades tend to move in opposite directions.
          </p>

          <p className="mt-2 text-caption text-quiet sm:hidden">Scroll across to see all courses.</p>
          <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Course correlation matrix">
            <table className="w-full border-collapse font-mono text-micro">
              <thead>
                <tr>
                  <th className="p-1.5 text-left text-quiet" />
                  {SUBJECT_CODES.map((c) => (
                    <th key={c} className="p-1.5 text-center text-quiet">
                      {SHORT_SUBJECT_NAMES[c].split(' ')[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SUBJECT_CODES.map((c1) => (
                  <tr key={c1}>
                    <td className="p-1.5 pr-2 text-left text-quiet">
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
                              ? 'var(--color-raised)'
                              : `color-mix(in srgb, var(--color-${r >= 0 ? 'emerald' : 'amber'}-400) ${alpha * 100}%, var(--color-canvas))`,
                          }}
                          className="border border-line p-2 text-center text-ink"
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

        <div className="min-w-0 bg-surface p-4 sm:p-6">
          <h2 className="text-lg font-bold text-ink">All course grades</h2>
          <p className="mt-1 text-sm text-quiet">
            The percentages are shares of {totalGradeCells} course grades. A student contributes one grade for each course on their result.
          </p>
          <div className="mt-5">
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {GRADE_ORDER.map((g) => {
                const count = batch.gradeTotals[g];
                const pct = ((count / Math.max(1, totalGradeCells)) * 100).toFixed(1);
                return (
                  <div
                    key={g}
                    className="rounded-lg border border-line bg-canvas p-2.5 text-center"
                  >
                    <div
                      className="font-mono text-sm font-bold"
                      style={{ color: GRADE_BAR_COLORS[g] }}
                    >
                      {g}
                    </div>
                    <div className="mt-1 font-mono-num text-sm font-semibold text-ink">
                      {count}
                    </div>
                    <div className="font-mono text-micro text-quiet">{pct}%</div>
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
