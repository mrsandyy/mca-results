import { useMemo, useState } from 'react';
import { Shuffle, Sparkles, Trophy, UserPlus, X } from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent } from '../types';
import { GRADE_BADGE_CLASSES, SHORT_SUBJECT_NAMES, SUBJECT_CODES } from '../utils/analytics';

interface CompareViewProps {
  batch: BatchAnalytics;
  compareRolls: string[];
  onSetCompareRolls: (rolls: string[]) => void;
  onSelectStudent: (student: EnrichedStudent) => void;
}

const SLOT_COLORS = ['#818cf8', '#34d399', '#38bdf8', '#fbbf24'];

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
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
            HEAD-TO-HEAD · UP TO 4 STUDENTS
          </span>
          <h2 className="mt-1 text-3xl font-black tracking-tight text-[#F5F5F5]">
            Compare Scorecards
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSetCompareRolls(['25223068', '25223041'])}
            className="rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 font-mono text-xs text-[#D4D4D4] hover:border-[#454545] hover:text-white"
          >
            #1 SPI vs #1 CPI
          </button>
          <button
            type="button"
            onClick={() => onSetCompareRolls(['25223066', '25223075', '25223043'])}
            className="rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 font-mono text-xs text-[#D4D4D4] hover:border-[#454545] hover:text-white"
          >
            Top 3 Surge
          </button>
          <button
            type="button"
            onClick={triggerRandomBattle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-3 py-1.5 font-mono text-xs text-indigo-200 hover:bg-indigo-500/25"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random 1v1
          </button>
        </div>
      </div>

      {/* Picker & Active Chips */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#262626] bg-[#0E0E0E] p-4">
        <div className="flex min-w-0 items-center gap-2">
          <UserPlus className="h-4 w-4 text-[#737373]" />
          <select
            value={pickerValue}
            aria-label="Add student to compare"
            disabled={compareRolls.length >= 4}
            onChange={(e) => addStudent(e.target.value)}
            className="min-w-0 max-w-full rounded-lg border border-[#262626] bg-[#0A0A0A] px-3 py-2 font-mono text-xs text-[#EDEDED] disabled:opacity-50"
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
              className="inline-flex items-center gap-2 rounded-lg border border-[#2E2E2E] bg-[#161616] px-2.5 py-1.5 text-xs"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: SLOT_COLORS[idx % SLOT_COLORS.length] }}
              />
              <button
                type="button"
                onClick={() => onSelectStudent(s)}
                className="font-medium text-[#F5F5F5] hover:underline"
              >
                {s.name}
              </button>
              <span className="font-mono text-[10px] text-[#737373]">{s.rollNo.slice(-3)}</span>
              <button
                type="button"
                onClick={() => removeStudent(s.rollNo)}
                aria-label={`Remove ${s.name} from comparison`}
                className="text-[#737373] hover:text-rose-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <label className="ml-auto flex cursor-pointer items-center gap-2 font-mono text-xs text-[#A3A3A3]">
          <input
            type="checkbox"
            checked={showBatchAvg}
            onChange={(e) => setShowBatchAvg(e.target.checked)}
            className="accent-indigo-400"
          />
          Overlay Batch Avg
        </label>
      </div>

      {selectedStudents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#2E2E2E] bg-[#0E0E0E] p-12 text-center">
          <p className="text-sm text-[#888888]">
            Select at least one student above (or click Random 1v1) to inspect the radar chart and
            subject battle table.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-px border border-[#262626] bg-[#262626] lg:grid-cols-[390px_1fr]">
          {/* Left: Radar Chart */}
          <div className="bg-[#0E0E0E] p-6">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">
              7-AXIS SUBJECT RADAR
            </span>
            <h2 className="mt-1 text-lg font-bold text-[#F5F5F5]">Shape of Performance</h2>

            <svg viewBox="0 0 380 380" className="mx-auto mt-4 w-full max-w-[360px]">
              {/* Concentric rings */}
              {[2, 4, 6, 8, 10].map((ring) => (
                <polygon
                  key={ring}
                  points={SUBJECT_CODES.map((_, idx) => radarPoint(idx, ring).join(',')).join(' ')}
                  fill="none"
                  stroke={ring === 10 ? '#333333' : '#1E1E1E'}
                  strokeWidth="1"
                />
              ))}

              {/* Spokes + Labels */}
              {SUBJECT_CODES.map((code, idx) => {
                const [x2, y2] = radarPoint(idx, 10);
                const [lx, ly] = radarPoint(idx, 11.7);
                return (
                  <g key={code}>
                    <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#222222" strokeWidth="1" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#A3A3A3"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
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
                  stroke="#737373"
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
            <div className="mt-2 flex flex-wrap justify-center gap-3 font-mono text-[11px]">
              {selectedStudents.map((s, idx) => (
                <span key={s.rollNo} className="flex items-center gap-1.5 text-[#D4D4D4]">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: SLOT_COLORS[idx % SLOT_COLORS.length] }}
                  />
                  {s.name.split(' ')[0]}
                </span>
              ))}
              {showBatchAvg && (
                <span className="flex items-center gap-1.5 text-[#737373]">
                  <span className="h-0.5 w-3 border-t border-dashed border-[#737373]" />
                  Batch Avg
                </span>
              )}
            </div>
          </div>

          {/* Right: Side-by-side Table & Verdict */}
          <div className="flex flex-col justify-between bg-[#0E0E0E] p-6">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#262626] font-mono text-[10px] uppercase tracking-[0.1em] text-[#737373]">
                    <th className="py-2.5 pr-4">Metric / Subject</th>
                    {selectedStudents.map((s, idx) => (
                      <th key={s.rollNo} className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1.5 text-[#F5F5F5]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: SLOT_COLORS[idx % SLOT_COLORS.length] }}
                          />
                          <span>{s.name.split(' ')[0]}</span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#666666]">{s.rollNo}</div>
                      </th>
                    ))}
                    <th className="py-2.5 pl-3 text-right">Batch Avg</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D1D1D]">
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-[#888888]">Sem III SPI</td>
                    {selectedStudents.map((s) => (
                      <td key={s.rollNo} className="px-3 py-2.5 text-center font-mono-num font-bold text-[#F5F5F5]">
                        {s.spi !== null ? s.spi.toFixed(2) : `${s.estimatedSpi.toFixed(2)}*`}
                      </td>
                    ))}
                    <td className="py-2.5 pl-3 text-right font-mono-num text-[#737373]">
                      {batch.meanSpi.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-[#888888]">Overall CPI</td>
                    {selectedStudents.map((s) => (
                      <td key={s.rollNo} className="px-3 py-2.5 text-center font-mono-num text-[#D4D4D4]">
                        {s.cpi !== null ? s.cpi.toFixed(2) : s.result}
                      </td>
                    ))}
                    <td className="py-2.5 pl-3 text-right font-mono-num text-[#737373]">
                      {batch.meanCpi.toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-[#888888]">Batch Rank (SPI)</td>
                    {selectedStudents.map((s) => (
                      <td key={s.rollNo} className="px-3 py-2.5 text-center font-mono-num text-indigo-300">
                        {s.spiRank ? `#${s.spiRank}` : '—'}
                      </td>
                    ))}
                    <td className="py-2.5 pl-3 text-right font-mono text-[#737373]">/ {batch.passedStudents.length}</td>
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
                          <div className="font-medium text-[#E5E5E5]">{stat.name}</div>
                          <div className="font-mono text-[10px] text-[#666666]">{stat.credits} credits</div>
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
                                  <span className="text-[10px] opacity-75">({sub.gradePoint})</span>
                                  {isWinner && <Trophy className="h-2.5 w-2.5 text-amber-300" />}
                                </span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-2.5 pl-3 text-right font-mono-num text-[#737373]">
                          {stat.avgGp.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedStudents.length >= 2 && (
              <div className="mt-6 rounded-lg border border-[#262626] bg-[#0A0A0A] p-4">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-indigo-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  TALE OF THE TAPE
                </div>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#D4D4D4]">
                  {selectedStudents.map((s) => (
                    <span
                      key={s.rollNo}
                      className="rounded border border-[#242424] bg-[#141414] px-2.5 py-1 font-mono"
                    >
                      {s.name.split(' ')[0]}: {winsByRoll[s.rollNo] ?? 0}/7 solo subject wins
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
