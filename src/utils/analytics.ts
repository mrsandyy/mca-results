import type {
  AwardCard,
  BatchAnalytics,
  EnrichedStudent,
  GradeLetter,
  ResultsDataset,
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
  O: 'var(--color-grade-o)',
  A: 'var(--color-grade-a)',
  B: 'var(--color-grade-b)',
  C: 'var(--color-grade-c)',
  D: 'var(--color-grade-d)',
  E: 'var(--color-grade-e)',
  F: 'var(--color-grade-f)',
};

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2))
    : sorted[mid];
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
    const oCount = s.subjects.filter((sub) => sub.grade === 'O').length;
    const fCount = s.subjects.filter((sub) => sub.grade === 'F').length;
    const delta = s.spi !== null && s.cpi !== null ? Number((s.spi - s.cpi).toFixed(2)) : null;
    const spiRank = spiRankMap.get(s.rollNo) ?? null;
    const cpiRank = cpiRankMap.get(s.rollNo) ?? null;
    return {
      ...s,
      spiRank,
      cpiRank,
      delta,
      oCount,
      fCount,
      subjectMap,
    };
  });

  const passedStudents = students.filter((s) => s.result === 'PASS');
  const failedStudents = students.filter((s) => s.result !== 'PASS');
  const spis = passedStudents.flatMap((s) => s.spi === null ? [] : [s.spi]);
  const cpis = passedStudents.flatMap((s) => s.cpi === null ? [] : [s.cpi]);

  const meanSpi = Number((spis.reduce((a, b) => a + b, 0) / spis.length).toFixed(2));
  const medianSpi = median(spis);

  const meanCpi = Number((cpis.reduce((a, b) => a + b, 0) / cpis.length).toFixed(2));

  const ninePointerCount = passedStudents.filter((s) => (s.spi ?? 0) >= 9.0).length;

  const gradeTotals: Record<GradeLetter, number> = { O: 0, A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
  for (const s of students) {
    for (const sub of s.subjects) {
      gradeTotals[sub.grade] = (gradeTotals[sub.grade] ?? 0) + 1;
    }
  }

  // Subject stats
  const subjectStats: SubjectStat[] = SUBJECT_CODES.flatMap((code) => {
    const entries = students
      .map((s) => ({ student: s, sub: s.subjectMap[code] }))
      .filter((x) => Boolean(x.sub));
    if (!entries.length) return [];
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
      avgGp: Number((gpSum / entries.length).toFixed(2)),
      entryCount: entries.length,
      oCount,
      fCount,
      gradeCounts,
      topStudents,
    };
  });

  // SPI Histogram buckets
  const bucketDefs = [
    { label: '<7.0', min: 0, max: 7.0 },
    { label: '7.0–7.5', min: 7.0, max: 7.5 },
    { label: '7.5–8.0', min: 7.5, max: 8.0 },
    { label: '8.0–8.5', min: 8.0, max: 8.5 },
    { label: '8.5–9.0', min: 8.5, max: 9.0 },
    { label: '9.0–10', min: 9.0, max: 10.01 },
  ];
  const spiBuckets: SpiBucket[] = bucketDefs.map((b) => ({
    ...b,
    students: passedStudents
      .filter((s) => s.spi !== null && s.spi >= b.min && s.spi < b.max)
      .sort((a, b2) => (b2.spi ?? 0) - (a.spi ?? 0)),
  }));

  // Show every student who shares a highest score.
  const mostOGrades = Math.max(0, ...students.map((student) => student.oCount));
  const awards: AwardCard[] = [
    {
      id: 'spi',
      title: 'Highest semester SPI',
      metric: (sortedBySpi[0]?.spi ?? 0).toFixed(2),
      description: 'Semester III score out of 10',
      students: students.filter((student) => student.spiRank === 1),
    },
    {
      id: 'cpi',
      title: 'Highest cumulative CPI',
      metric: (sortedByCpi[0]?.cpi ?? 0).toFixed(2),
      description: 'Cumulative score out of 10',
      students: students.filter((student) => student.cpiRank === 1),
    },
    {
      id: 'o-grades',
      title: 'Most O grades',
      metric: String(mostOGrades),
      description: 'O is the highest course grade (10 points)',
      students: mostOGrades ? students.filter((student) => student.oCount === mostOGrades) : [],
    },
  ].filter((award) => award.students.length > 0);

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

  return {
    students,
    passedStudents,
    failedStudents,
    passRate: Number(((passedStudents.length / students.length) * 100).toFixed(1)),
    meanSpi,
    medianSpi,
    meanCpi,
    ninePointerCount,
    subjectStats,
    spiBuckets,
    awards,
    correlations,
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
