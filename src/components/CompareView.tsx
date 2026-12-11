import { useMemo, useState } from 'react';
import { Shuffle, Trophy, UserPlus, X } from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent } from '../types';
import { GRADE_BADGE_CLASSES, SHORT_SUBJECT_NAMES, SUBJECT_CODES } from '../utils/analytics';

interface CompareViewProps {
  batch: BatchAnalytics;
  compareRolls: string[];
  onSetCompareRolls: (rolls: string[]) => void;
  onSelectStudent: (student: EnrichedStudent) => void;
}

const SLOT_COLORS = ['var(--color-accent)', 'var(--color-sky-500)', 'var(--color-rose-400)', 'var(--color-amber-400)'];

export function CompareView({
  batch,
  compareRolls,
  onSetCompareRolls,
  onSelectStudent,
}: CompareViewProps) {
  const [showBatchAvg, setShowBatchAvg] = useState(true);
  const [pickerValue, setPickerValue] = useState('');

  const selectedStudents = useMemo(
    () =>
      compareRolls
        .map((r) => batch.students.find((s) => s.rollNo === r))
        .filter((s): s is EnrichedStudent => Boolean(s)),
    [compareRolls, batch.students]
  );

  const sortedStudents = useMemo(
    () => [...batch.students].sort((a, b) => a.rollNo.localeCompare(b.rollNo)),
    [batch.students]
  );

  const addStudent = (rollNo: string) => {
    if (!rollNo || compareRolls.includes(rollNo) || compareRolls.length >= 4) return;
    onSetCompareRolls([...compareRolls, rollNo]);
    setPickerValue('');
  };

  const removeStudent = (rollNo: string) => {
    onSetCompareRolls(compareRolls.filter((r) => r !== rollNo));
  };

  const triggerRandomBattle = () => {
    const pool = batch.students;
    const i1 = Math.floor(Math.random() * pool.length);
    let i2 = Math.floor(Math.random() * pool.length);
    if (i2 === i1) i2 = (i1 + 1) % pool.length;
    onSetCompareRolls([pool[i1].rollNo, pool[i2].rollNo]);
  };

  // Radar geometry
  const cx = 190;
  const cy = 190;
  const maxR = 132;
  const radarPoint = (axisIdx: number, gp: number) => {
    const angle = (Math.PI * 2 * axisIdx) / SUBJECT_CODES.length - Math.PI / 2;
    const radius = (Math.max(0, Math.min(10, gp)) / 10) * maxR;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)] as const;
  };

  const batchAvgPolygon = SUBJECT_CODES.map((code, idx) => {
    const avg = batch.subjectStats.find((s) => s.code === code)?.avgGp ?? 7;
    return radarPoint(idx, avg).join(',');
  }).join(' ');

  // Head-to-head tally for 2+ students
  const winsByRoll = useMemo(() => {
    const map: Record<string, number> = {};
    selectedStudents.forEach((s) => (map[s.rollNo] = 0));
    if (selectedStudents.length < 2) return map;
    for (const code of SUBJECT_CODES) {
      const gps = selectedStudents.map((s) => s.subjectMap[code]?.gradePoint ?? 0);
      const best = Math.max(...gps);
      if (gps.filter((g) => g === best).length === 1) {
        const winner = selectedStudents.find((s) => (s.subjectMap[code]?.gradePoint ?? 0) === best);
        if (winner) map[winner.rollNo] += 1;
      }
    }
    return map;
  }, [selectedStudents]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-micro uppercase tracking-[0.12em] text-quiet">
            UP TO 4 RESULTS
          </span>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-ink">
            Compare results
          </h1>
          <p className="mt-2 max-w-prose text-sm text-copy">
            Compare course grades and semester scores side by side. Select a name to open the full result.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSetCompareRolls([...new Set(batch.awards
              .filter((award) => award.id === 'spi' || award.id === 'cpi')
              .flatMap((award) => award.students.map((student) => student.rollNo)))].slice(0, 4))}
            className="border border-line bg-surface px-3 py-2 text-sm text-copy hover:border-edge hover:text-ink"
          >
            Highest SPI and CPI
          </button>
          <button
            type="button"
            onClick={triggerRandomBattle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-3 py-1.5 font-mono text-xs text-indigo-200 hover:bg-indigo-500/25"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random pair
          </button>
        </div>
      </div>

      {/* Picker & Active Chips */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex min-w-0 items-center gap-2">
          <UserPlus className="h-4 w-4 text-quiet" />
          <select
            aria-label="Add a result to compare"
            value={pickerValue}
            disabled={compareRolls.length >= 4}
            onChange={(e) => addStudent(e.target.value)}
            className="min-w-0 rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:outline-none disabled:opacity-50"
          >
            <option value="">
              {compareRolls.length >= 4 ? 'Max 4 students selected' : '+ Add student to compare...'}
            </option>
            {sortedStudents
              .filter((s) => !compareRolls.includes(s.rollNo))
              .map((s) => (
                <option key={s.rollNo} value={s.rollNo}>
                  {s.rollNo} — {s.name} ({s.spi !== null ? s.spi.toFixed(2) : 'FAIL'})
                </option>
              ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedStudents.map((s, idx) => (
            <div
              key={s.rollNo}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-raised px-2.5 py-1.5 text-xs"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: SLOT_COLORS[idx % SLOT_COLORS.length] }}
              />
              <button
                type="button"
                onClick={() => onSelectStudent(s)}
                className="result-action text-left font-medium"
                aria-label={`View result for ${s.name}`}
              >
                {s.name} ↗
              </button>
              <span className="font-mono text-micro text-quiet">{s.rollNo.slice(-3)}</span>
              <button
                type="button"
                onClick={() => removeStudent(s.rollNo)}
                aria-label={`Remove ${s.name} from comparison`}
                className="text-quiet hover:text-rose-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <label className="ml-auto flex cursor-pointer items-center gap-2 font-mono text-xs text-quiet">
          <input
            type="checkbox"
            checked={showBatchAvg}
            onChange={(e) => setShowBatchAvg(e.target.checked)}
            className="accent-indigo-400"
          />
          Show average on chart
        </label>
      </div>

      {selectedStudents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface p-12 text-center">
          <p className="text-sm text-quiet">
            Add a result above to compare it with the batch, or pick a random pair.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-px border border-line bg-line lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
          {/* Left: Radar Chart */}
          <div className="min-w-0 bg-surface p-4 sm:p-6">
            <h2 className="text-lg font-bold text-ink">Course grade profile</h2>
            <p className="mt-1 text-sm text-quiet">Each spoke is one course. The outer edge represents 10 grade points.</p>

            <svg viewBox="0 0 380 380" className="mx-auto mt-4 w-full max-w-[360px]">
              {/* Concentric rings */}
              {[2, 4, 6, 8, 10].map((ring) => (
                <polygon
                  key={ring}
                  points={SUBJECT_CODES.map((_, idx) => radarPoint(idx, ring).join(',')).join(' ')}
                  fill="none"
                  stroke={ring === 10 ? 'var(--color-edge)' : 'var(--color-line)'}
                  strokeWidth="1"
                />
              ))}

              {/* Spokes + Labels */}
              {SUBJECT_CODES.map((code, idx) => {
                const [x2, y2] = radarPoint(idx, 10);
                const [lx, ly] = radarPoint(idx, 11.7);
                return (
                  <g key={code}>
                    <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="var(--color-line)" strokeWidth="1" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="var(--color-copy)"
                      fontSize="10"
                      fontFamily="JetBrains Mono"
                    >
                      {SHORT_SUBJECT_NAMES[code]}
                    </text>
                  </g>
                );
              })}

              {/* Batch Average Polygon */}
              {showBatchAvg && (
                <polygon
                  points={batchAvgPolygon}
                  fill="rgba(255,255,255,0.04)"
                  stroke="var(--color-quiet)"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                />
              )}

              {/* Student Polygons */}
              {selectedStudents.map((s, idx) => {
                const color = SLOT_COLORS[idx % SLOT_COLORS.length];
                const pts = SUBJECT_CODES.map((code, ax) =>
                  radarPoint(ax, s.subjectMap[code]?.gradePoint ?? 0).join(',')
                ).join(' ');
                return (
                  <polygon
                    key={s.rollNo}
                    points={pts}
                    fill={color}
                    fillOpacity="0.14"
                    stroke={color}
                    strokeWidth="2"
                  />
                );
              })}
            </svg>

            {/* Legend */}
            <div className="mt-2 flex flex-wrap justify-center gap-3 font-mono text-micro">
              {selectedStudents.map((s, idx) => (
                <span key={s.rollNo} className="flex items-center gap-1.5 text-copy">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: SLOT_COLORS[idx % SLOT_COLORS.length] }}
                  />
                  {s.name.split(' ')[0]}
                </span>
              ))}
              {showBatchAvg && (
                <span className="flex items-center gap-1.5 text-quiet">
                  <span className="h-0.5 w-3 border-t border-dashed border-edge" />
                  Batch Avg
                </span>
              )}
            </div>
          </div>

          {/* Right: Side-by-side Table & Verdict */}
          <div className="min-w-0 bg-surface p-4 sm:p-6">
            <h2 className="text-lg font-bold text-ink">Scores and grades</h2>
            <p className="mt-1 mb-3 text-sm text-quiet">
              Semester SPI and cumulative CPI averages use published scores. A * marks a grade-based SPI estimate.
            </p>
            <p className="mb-2 text-caption text-quiet sm:hidden">Scroll across to see all columns.</p>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Side-by-side grades">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-line font-mono text-micro uppercase tracking-[0.1em] text-quiet">
                    <th className="min-w-24 py-2.5 pr-4">Metric / Course</th>
                    {selectedStudents.map((s, idx) => (
                      <th key={s.rollNo} className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-ink">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: SLOT_COLORS[idx % SLOT_COLORS.length] }}
                          />
                          <span>{s.name.split(' ')[0]}</span>
                        </div>
                        <div className="mt-0.5 text-micro text-quiet">{s.rollNo}</div>
                      </th>
                    ))}
                    <th className="py-2.5 pl-3 text-right">Batch Avg</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-quiet">Semester SPI</td>
                    {selectedStudents.map((s) => (
                      <td key={s.rollNo} className="px-3 py-2.5 text-center font-mono-num font-bold text-ink">
                        {s.spi !== null ? s.spi.toFixed(2) : `${s.estimatedSpi.toFixed(2)}*`}
                      </td>
                    ))}
                    <td className="py-2.5 pl-3 text-right font-mono-num text-quiet">
                      {batch.meanSpi.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-quiet">Cumulative CPI</td>
                    {selectedStudents.map((s) => (
                      <td key={s.rollNo} className="px-3 py-2.5 text-center font-mono-num text-copy">
                        {s.cpi !== null ? s.cpi.toFixed(2) : '—'}
                      </td>
                    ))}
                    <td className="py-2.5 pl-3 text-right font-mono-num text-quiet">
                      {batch.meanCpi.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-quiet">Semester rank</td>
                    {selectedStudents.map((s) => (
                      <td key={s.rollNo} className="px-3 py-2.5 text-center font-mono-num text-indigo-300">
                        {s.spiRank ? `#${s.spiRank}` : '—'}
                      </td>
                    ))}
                    <td className="py-2.5 pl-3 text-right font-mono text-quiet">/ {batch.passedStudents.length}</td>
                  </tr>

                  {SUBJECT_CODES.map((code) => {
                    const stat = batch.subjectStats.find((st) => st.code === code)!;
                    const gps = selectedStudents.map((s) => s.subjectMap[code]?.gradePoint ?? 0);
                    const best = Math.max(...gps);
                    const hasUniqueWinner =
                      selectedStudents.length > 1 && gps.filter((g) => g === best).length === 1;
                    return (
                      <tr key={code}>
                        <td className="py-2.5 pr-4">
                          <div className="font-medium text-copy">{stat.name}</div>
                          <div className="font-mono text-micro text-quiet">{stat.credits} credits</div>
                        </td>
                        {selectedStudents.map((s) => {
                          const sub = s.subjectMap[code];
                          const isWinner = hasUniqueWinner && sub?.gradePoint === best;
                          return (
                            <td key={s.rollNo} className="px-3 py-2.5 text-center">
                              {sub && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-xs font-semibold ${
                                    GRADE_BADGE_CLASSES[sub.grade]
                                  } ${isWinner ? 'ring-1 ring-white/40' : ''}`}
                                >
                                  {sub.grade}
                                  <span className="text-micro opacity-75">({sub.gradePoint})</span>
                                  {isWinner && <Trophy className="h-2.5 w-2.5 text-amber-300" />}
                                </span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-2.5 pl-3 text-right font-mono-num text-quiet">
                          {stat.avgGp.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedStudents.length >= 2 && (
              <div className="mt-6 rounded-lg border border-line bg-canvas p-4">
                <div className="flex items-center gap-2 font-mono text-micro uppercase tracking-[0.12em] text-indigo-300">
                  Courses led outright
                </div>
                <p className="mt-1 text-sm text-quiet">Counts courses where one selected student earned a higher grade than everyone else in this comparison.</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-copy">
                  {selectedStudents.map((s) => (
                    <span
                      key={s.rollNo}
                      className="rounded border border-line bg-surface px-2.5 py-1 font-mono"
                    >
                      {s.name.split(' ')[0]}: {winsByRoll[s.rollNo] ?? 0} of {SUBJECT_CODES.length} courses
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
