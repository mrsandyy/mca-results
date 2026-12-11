import { DEVELOPER_INSTAGRAM, DEVELOPER_NAME, DEVELOPER_SITE } from '../credits';
import type {
  AwardCard,
  BatchAnalytics,
  EnrichedStudent,
  GradeLetter,
  ResultsDataset,
  RollBlockStat,
  SpiBucket,
  StudentRecord,
  SubjectResult,
  SubjectStat,
} from '../types';

export const GRADE_ORDER: GradeLetter[] = ['O', 'A', 'B', 'C', 'D', 'E', 'F'];

export const GRADE_POINTS: Record<GradeLetter, number> = {
  O: 10,
  A: 9,
  B: 8,
  C: 7,
  D: 6,
  E: 5,
  F: 0,
};

export const SHORT_SUBJECT_NAMES: Record<string, string> = {
  CA403101CA: 'Java / OOP',
  CA403102CA: 'Data Science',
  CA403103CA: 'ADA',
  CA403104CA: 'Comp. Network',
  CA403105CA: 'Compiler Design',
  CA403401CA: 'Lab 301',
  CA403402CA: 'Lab 302',
};

export const SUBJECT_CODES = [
  'CA403105CA',
  'CA403104CA',
  'CA403103CA',
  'CA403102CA',
  'CA403101CA',
  'CA403401CA',
  'CA403402CA',
];

export const GRADE_BADGE_CLASSES: Record<GradeLetter, string> = {
  O: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  A: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  B: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  C: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  D: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  E: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  F: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export const GRADE_BAR_COLORS: Record<GradeLetter, string> = {
  O: '#10b981',
  A: '#38bdf8',
  B: '#818cf8',
  C: '#a78bfa',
  D: '#f59e0b',
  E: '#fb923c',
  F: '#f43f5e',
};

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2))
    : sorted[mid];
}

function stdDev(values: number[]): number {
  if (values.length <= 1) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 2) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  return den === 0 ? 0 : Number((num / den).toFixed(2));
}

function assignArchetype(s: {
  result: string;
  spi: number | null;
  cpi: number | null;
  delta: number | null;
  oCount: number;
  labVsTheory: number;
  consistencyStd: number;
}): EnrichedStudent['archetype'] {
  if (s.result !== 'PASS') {
    return {
      title: 'Backlog Recovery Mode',
      subtitle: 'Use the What-If simulator to plan your clearance path',
      accent: 'rose',
    };
  }
  if ((s.spi ?? 0) >= 9.5) {
    return {
      title: 'Apex Scholar',
      subtitle: 'Top echelon of the Autumn 2026 batch',
      accent: 'emerald',
    };
  }
  if ((s.delta ?? 0) >= 0.5) {
    return {
      title: 'Comeback Surge',
      subtitle: 'Massive Sem III momentum above overall CPI',
      accent: 'indigo',
    };
  }
  if (s.oCount >= 3) {
    return {
      title: 'O-Grade Collector',
      subtitle: `${s.oCount} Outstandings on the Sem III sheet`,
      accent: 'sky',
    };
  }
  if (s.consistencyStd <= 0.75 && (s.spi ?? 0) >= 8.0) {
    return {
      title: 'Steady Precision',
      subtitle: 'Minimal variance across every course',
      accent: 'indigo',
    };
  }
  if (s.labVsTheory >= 1.6) {
    return {
      title: 'Lab Specialist',
      subtitle: 'Practical labs carried heavy points',
      accent: 'amber',
    };
  }
  if (s.labVsTheory <= -0.6) {
    return {
      title: 'Theory Titan',
      subtitle: 'Outscored labs in core 4-credit theory',
      accent: 'sky',
    };
  }
  if ((s.spi ?? 0) >= 9.0) {
    return {
      title: '9-Pointer Club',
      subtitle: 'Elite 9.0+ SPI club member',
      accent: 'emerald',
    };
  }
  return {
    title: 'All-Clear Finisher',
    subtitle: 'Clean 24/24 credit sweep in Sem III',
    accent: 'zinc',
  };
}

export function buildAnalytics(dataset: ResultsDataset): BatchAnalytics {
  const rawStudents: StudentRecord[] = dataset.students;

  // Competition ranking for PASS students
  const passedRaw = rawStudents.filter((s) => s.result === 'PASS' && s.spi !== null && s.cpi !== null);
  const sortedBySpi = [...passedRaw].sort((a, b) => (b.spi! - a.spi!) || (b.cpi! - a.cpi!));
  const sortedByCpi = [...passedRaw].sort((a, b) => (b.cpi! - a.cpi!) || (b.spi! - a.spi!));

  const spiRankMap = new Map<string, number>();
  let lastSpi: number | null = null;
  let lastRank = 0;
  sortedBySpi.forEach((s, idx) => {
    if (s.spi !== lastSpi) {
      lastRank = idx + 1;
      lastSpi = s.spi;
    }
    spiRankMap.set(s.rollNo, lastRank);
  });

  const cpiRankMap = new Map<string, number>();
  let lastCpi: number | null = null;
  let lastCpiRank = 0;
  sortedByCpi.forEach((s, idx) => {
    if (s.cpi !== lastCpi) {
      lastCpiRank = idx + 1;
      lastCpi = s.cpi;
    }
    cpiRankMap.set(s.rollNo, lastCpiRank);
  });

  const students: EnrichedStudent[] = rawStudents.map((s) => {
    const subjectMap: Record<string, SubjectResult> = {};
    for (const sub of s.subjects) {
      subjectMap[sub.code] = sub;
    }
    const theorySubs = s.subjects.filter((sub) => !sub.code.includes('4034'));
    const labSubs = s.subjects.filter((sub) => sub.code.includes('4034'));
    const theoryAvg = Number(
      (theorySubs.reduce((acc, sub) => acc + sub.gradePoint, 0) / Math.max(1, theorySubs.length)).toFixed(2)
    );
    const labAvg = Number(
      (labSubs.reduce((acc, sub) => acc + sub.gradePoint, 0) / Math.max(1, labSubs.length)).toFixed(2)
    );
    const labVsTheory = Number((labAvg - theoryAvg).toFixed(2));
    const consistencyStd = Number(stdDev(s.subjects.map((sub) => sub.gradePoint)).toFixed(2));
    const oCount = s.subjects.filter((sub) => sub.grade === 'O').length;
    const fCount = s.subjects.filter((sub) => sub.grade === 'F').length;
    const delta = s.spi !== null && s.cpi !== null ? Number((s.spi - s.cpi).toFixed(2)) : null;
    const spiRank = spiRankMap.get(s.rollNo) ?? null;
    const cpiRank = cpiRankMap.get(s.rollNo) ?? null;
    const percentile =
      spiRank !== null
        ? Number((((passedRaw.length - spiRank + 1) / passedRaw.length) * 100).toFixed(1))
        : null;

    return {
      ...s,
      spiRank,
      cpiRank,
      percentile,
      delta,
      oCount,
      fCount,
      theoryAvg,
      labAvg,
      labVsTheory,
      consistencyStd,
      archetype: assignArchetype({
        result: s.result,
        spi: s.spi,
        cpi: s.cpi,
        delta,
        oCount,
        labVsTheory,
        consistencyStd,
      }),
      subjectMap,
    };
  });

  const passedStudents = students.filter((s) => s.result === 'PASS');
  const failedStudents = students.filter((s) => s.result !== 'PASS');
  const spis = passedStudents.map((s) => s.spi!);
  const cpis = passedStudents.map((s) => s.cpi!);

  const meanSpi = Number((spis.reduce((a, b) => a + b, 0) / spis.length).toFixed(2));
  const medianSpi = median(spis);
  const maxSpi = Math.max(...spis);
  const minSpi = Math.min(...spis);

  const meanCpi = Number((cpis.reduce((a, b) => a + b, 0) / cpis.length).toFixed(2));
  const medianCpi = median(cpis);
  const maxCpi = Math.max(...cpis);

  const totalCreditsEarned = students.reduce((sum, s) => sum + s.earnCredit, 0);
  const totalOGrades = students.reduce((sum, s) => sum + s.oCount, 0);
  const ninePointerCount = passedStudents.filter((s) => (s.spi ?? 0) >= 9.0).length;

  const gradeTotals: Record<GradeLetter, number> = { O: 0, A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
  for (const s of students) {
    for (const sub of s.subjects) {
      gradeTotals[sub.grade] = (gradeTotals[sub.grade] ?? 0) + 1;
    }
  }

  // Subject stats
  const subjectStats: SubjectStat[] = SUBJECT_CODES.map((code) => {
    const entries = students
      .map((s) => ({ student: s, sub: s.subjectMap[code] }))
      .filter((x) => Boolean(x.sub));
    const first = entries[0].sub;
    const gradeCounts: Record<GradeLetter, number> = { O: 0, A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
    let gpSum = 0;
    for (const { sub } of entries) {
      gradeCounts[sub.grade] = (gradeCounts[sub.grade] ?? 0) + 1;
      gpSum += sub.gradePoint;
    }
    const fCount = gradeCounts.F;
    const oCount = gradeCounts.O;
    const topStudents = entries
      .filter((x) => x.sub.grade === 'O')
      .map((x) => x.student)
      .sort((a, b) => (b.spi ?? 0) - (a.spi ?? 0));

    return {
      code,
      name: first.name,
      shortName: SHORT_SUBJECT_NAMES[code] ?? first.name,
      credits: first.standardCredits,
      isLab: code.includes('4034'),
      avgGp: Number((gpSum / entries.length).toFixed(2)),
      passRate: Number((((entries.length - fCount) / entries.length) * 100).toFixed(1)),
      oCount,
      fCount,
      gradeCounts,
      topStudents,
    };
  });

  // SPI Histogram buckets
  const bucketDefs = [
    { label: '5.5–6.0', min: 5.5, max: 6.0 },
    { label: '6.0–6.5', min: 6.0, max: 6.5 },
    { label: '6.5–7.0', min: 6.5, max: 7.0 },
    { label: '7.0–7.5', min: 7.0, max: 7.5 },
    { label: '7.5–8.0', min: 7.5, max: 8.0 },
    { label: '8.0–8.5', min: 8.0, max: 8.5 },
    { label: '8.5–9.0', min: 8.5, max: 9.0 },
    { label: '9.0–9.5', min: 9.0, max: 9.5 },
    { label: '9.5–10', min: 9.5, max: 10.01 },
  ];
  const spiBuckets: SpiBucket[] = bucketDefs.map((b) => ({
    ...b,
    students: passedStudents
      .filter((s) => s.spi! >= b.min && s.spi! < b.max)
      .sort((a, b2) => (b2.spi ?? 0) - (a.spi ?? 0)),
  }));

  // Awards ("Batch Wrapped")
  const spiKing = [...passedStudents].sort((a, b) => (b.spi! - a.spi!) || (b.cpi! - a.cpi!))[0];
  const cpiKing = [...passedStudents].sort((a, b) => (b.cpi! - a.cpi!) || (b.spi! - a.spi!))[0];
  const comebackKing = [...passedStudents].sort((a, b) => (b.delta ?? -99) - (a.delta ?? -99))[0];
  const oCollector = [...students].sort((a, b) => (b.oCount - a.oCount) || ((b.spi ?? 0) - (a.spi ?? 0)))[0];
  const consistentStar = [...passedStudents]
    .filter((s) => (s.spi ?? 0) >= 8.5)
    .sort((a, b) => a.consistencyStd - b.consistencyStd || (b.spi ?? 0) - (a.spi ?? 0))[0];
  const theoryTitan = [...passedStudents].sort((a, b) => b.theoryAvg - a.theoryAvg || (b.spi ?? 0) - (a.spi ?? 0))[0];
  const labCarry = [...passedStudents].sort((a, b) => b.labVsTheory - a.labVsTheory || b.labAvg - a.labAvg)[0];

  const awards: AwardCard[] = [
    {
      id: 'spi-king',
      tag: 'SEM III TOPPER',
      title: 'Peak Semester SPI',
      metric: spiKing.spi!.toFixed(2),
      metricLabel: 'SPI · Rank #1',
      description: `Scored ${spiKing.oCount} O-grades to lead all 109 students in Sem III.`,
      student: spiKing,
      accent: 'emerald',
    },
    {
      id: 'cpi-king',
      tag: 'OVERALL CROWN',
      title: 'Batch CPI Leader',
      metric: cpiKing.cpi!.toFixed(2),
      metricLabel: 'CPI · Rank #1',
      description: `Holds the highest cumulative CPI across three semesters (${cpiKing.spi!.toFixed(2)} Sem III).`,
      student: cpiKing,
      accent: 'sky',
    },
    {
      id: 'comeback',
      tag: 'BIGGEST GLOW-UP',
      title: 'Comeback Surge',
      metric: `+${comebackKing.delta!.toFixed(2)}`,
      metricLabel: 'SPI vs CPI',
      description: `Jumped from ${comebackKing.cpi!.toFixed(2)} CPI to a massive ${comebackKing.spi!.toFixed(2)} SPI this term.`,
      student: comebackKing,
      accent: 'indigo',
    },
    {
      id: 'o-collector',
      tag: 'MAX OUTSTANDINGS',
      title: 'O-Grade Collector',
      metric: `${oCollector.oCount}/7`,
      metricLabel: 'O Grades',
      description: `Collected ${oCollector.oCount} Outstanding (10 GP) grades in a single semester.`,
      student: oCollector,
      accent: 'amber',
    },
    {
      id: 'consistent',
      tag: 'LOWEST VARIANCE',
      title: 'Steady Precision',
      metric: `±${consistentStar.consistencyStd.toFixed(2)}`,
      metricLabel: 'GP Std Dev',
      description: `Zero wobble across all 7 courses while maintaining a ${consistentStar.spi!.toFixed(2)} SPI.`,
      student: consistentStar,
      accent: 'indigo',
    },
    {
      id: 'theory-titan',
      tag: '4-CREDIT DOMINANCE',
      title: 'Theory Titan',
      metric: theoryTitan.theoryAvg.toFixed(2),
      metricLabel: 'Theory Avg GP',
      description: `Highest average grade point across the five core 4-credit theory subjects.`,
      student: theoryTitan,
      accent: 'emerald',
    },
    {
      id: 'lab-wizard',
      tag: 'PRACTICAL CARRY',
      title: 'Lab Overdrive',
      metric: `+${labCarry.labVsTheory.toFixed(2)}`,
      metricLabel: 'Lab − Theory',
      description: `Averaged ${labCarry.labAvg.toFixed(2)} in practical labs vs ${labCarry.theoryAvg.toFixed(2)} in theory.`,
      student: labCarry,
      accent: 'amber',
    },
  ];

  // Subject correlations
  const correlations: Record<string, Record<string, number>> = {};
  for (const c1 of SUBJECT_CODES) {
    correlations[c1] = {};
    for (const c2 of SUBJECT_CODES) {
      const pairs = students
        .filter((s) => s.subjectMap[c1] && s.subjectMap[c2])
        .map((s) => [s.subjectMap[c1].gradePoint, s.subjectMap[c2].gradePoint]);
      correlations[c1][c2] = pearsonCorrelation(
        pairs.map((p) => p[0]),
        pairs.map((p) => p[1])
      );
    }
  }

  // Roll block mythbuster
  const blockRanges = [
    { label: 'Block I', range: '001–030', start: 25223001, end: 25223030 },
    { label: 'Block II', range: '031–060', start: 25223031, end: 25223060 },
    { label: 'Block III', range: '061–090', start: 25223061, end: 25223090 },
    { label: 'Block IV', range: '091–110', start: 25223091, end: 25223110 },
  ];
  const rollBlocks: RollBlockStat[] = blockRanges.map((b) => {
    const group = students.filter((s) => {
      const n = Number(s.rollNo);
      return n >= b.start && n <= b.end;
    });
    const passGrp = group.filter((s) => s.result === 'PASS');
    const avgSpi = passGrp.length
      ? Number((passGrp.reduce((acc, s) => acc + s.spi!, 0) / passGrp.length).toFixed(2))
      : 0;
    return {
      label: b.label,
      range: b.range,
      count: group.length,
      passCount: passGrp.length,
      passRate: Number(((passGrp.length / Math.max(1, group.length)) * 100).toFixed(1)),
      avgSpi,
      oCount: group.reduce((acc, s) => acc + s.oCount, 0),
    };
  });

  return {
    students,
    passedStudents,
    failedStudents,
    passRate: Number(((passedStudents.length / students.length) * 100).toFixed(1)),
    meanSpi,
    medianSpi,
    maxSpi,
    minSpi,
    meanCpi,
    medianCpi,
    maxCpi,
    totalCreditsEarned,
    totalOGrades,
    ninePointerCount,
    subjectStats,
    spiBuckets,
    awards,
    correlations,
    rollBlocks,
    gradeTotals,
  };
}

export function exportStudentsCsv(students: EnrichedStudent[]): void {
  const headers = [
    'Roll No',
    'Enrollment No',
    'Name',
    'Result',
    'SPI',
    'CPI',
    'SPI Rank',
    'CPI Rank',
    'Earn Credit',
    'Due Credit',
    ...SUBJECT_CODES.map((c) => `${SHORT_SUBJECT_NAMES[c]} (${c})`),
  ];

  const escapeCsv = (val: string | number | null) => {
    const str = val === null ? '' : String(val);
    return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
  };

  const rows = students.map((s) => [
    s.rollNo,
    s.enrollmentNo,
    s.name,
    s.result,
    s.spi ?? '',
    s.cpi ?? '',
    s.spiRank ?? '',
    s.cpiRank ?? '',
    s.earnCredit,
    s.dueCredit,
    ...SUBJECT_CODES.map((c) => s.subjectMap[c]?.grade ?? ''),
  ]);

  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'nitrr_mca_sem3_results.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadWrappedCardPng(student: EnrichedStudent, batch: BatchAnalytics): void {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle ambient glow
  const grad = ctx.createRadialGradient(540, 120, 40, 540, 220, 620);
  grad.addColorStop(0, 'rgba(120, 119, 198, 0.22)');
  grad.addColorStop(1, 'rgba(10, 10, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  // Outer border
  ctx.strokeStyle = '#262626';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 984, 1254);

  // Header metadata
  ctx.fillStyle = '#737373';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('NIT RAIPUR · MCA III SEMESTER · AUTUMN 2026', 96, 112);

  ctx.fillStyle = '#525252';
  ctx.fillText(`ROLL ${student.rollNo} · ENR ${student.enrollmentNo}`, 96, 148);

  // Divider
  ctx.strokeStyle = '#262626';
  ctx.beginPath();
  ctx.moveTo(96, 180);
  ctx.lineTo(984, 180);
  ctx.stroke();

  // Name
  ctx.fillStyle = '#F5F5F5';
  ctx.font = '800 54px Inter, sans-serif';
  const words = student.name.split(' ');
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 18) {
      line1 = (line1 + ' ' + w).trim();
    } else {
      line2 = (line2 + ' ' + w).trim();
    }
  }
  ctx.fillText(line1, 96, 260);
  if (line2) {
    ctx.fillText(line2, 96, 322);
  }

  // Archetype pill
  const pillY = line2 ? 360 : 300;
  ctx.fillStyle = '#171717';
  ctx.fillRect(96, pillY, 420, 46);
  ctx.strokeStyle = '#333333';
  ctx.strokeRect(96, pillY, 420, 46);
  ctx.fillStyle = '#A5B4FC';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(student.archetype.title.toUpperCase(), 116, pillY + 30);

  // Big KPI Grid
  const kpiY = pillY + 86;
  const kpis = [
    { label: 'SEM III SPI', val: student.spi !== null ? student.spi.toFixed(2) : `${student.estimatedSpi.toFixed(2)}*` },
    { label: 'OVERALL CPI', val: student.cpi !== null ? student.cpi.toFixed(2) : student.result },
    { label: 'BATCH RANK', val: student.spiRank !== null ? `#${student.spiRank}/${batch.passedStudents.length}` : 'DUE' },
  ];
  kpis.forEach((k, i) => {
    const x = 96 + i * 304;
    ctx.fillStyle = '#111111';
    ctx.fillRect(x, kpiY, 280, 150);
    ctx.strokeStyle = '#262626';
    ctx.strokeRect(x, kpiY, 280, 150);
    ctx.fillStyle = '#737373';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(k.label, x + 24, kpiY + 42);
    ctx.fillStyle = '#F5F5F5';
    ctx.font = '800 50px "JetBrains Mono", monospace';
    ctx.fillText(k.val, x + 24, kpiY + 114);
  });

  // Subject breakdown
  const listY = kpiY + 200;
  ctx.fillStyle = '#737373';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('COURSE PERFORMANCE VS BATCH AVG', 96, listY);

  student.subjects.forEach((sub, idx) => {
    const y = listY + 36 + idx * 72;
    ctx.fillStyle = '#111111';
    ctx.fillRect(96, y, 888, 56);
    ctx.strokeStyle = '#1F1F1F';
    ctx.strokeRect(96, y, 888, 56);

    ctx.fillStyle = '#E5E5E5';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(SHORT_SUBJECT_NAMES[sub.code] ?? sub.name, 120, y + 36);

    const avg = batch.subjectStats.find((s) => s.code === sub.code)?.avgGp ?? 0;
    const diff = Number((sub.gradePoint - avg).toFixed(2));
    ctx.fillStyle = diff >= 0 ? '#34D399' : '#FB7185';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(`${diff >= 0 ? '+' : ''}${diff.toFixed(2)} vs avg`, 590, y + 35);

    ctx.fillStyle = '#F5F5F5';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(`${sub.grade} (${sub.gradePoint})`, 840, y + 36);
  });

  // Footer
  ctx.fillStyle = '#525252';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(`CREDITS: ${student.earnCredit}/${student.offerCredit} · BATCH MEDIAN SPI: ${batch.medianSpi.toFixed(2)}`, 96, 1255);

  ctx.fillStyle = '#888888';
  ctx.fillText(`Developed by ${DEVELOPER_NAME} · ${DEVELOPER_SITE} · @${DEVELOPER_INSTAGRAM}`, 96, 1282);

  const link = document.createElement('a');
  link.download = `mca_wrapped_${student.rollNo}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
