export type GradeLetter = 'O' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface ScorecardCourse {
  srNo: number;
  code: string;
  name: string;
  grade: string;
  credits: number;
}

export interface SubjectResult extends ScorecardCourse {
  grade: GradeLetter;
  gradePoint: number;
  standardCredits: number;
}

export interface ScorecardRecord {
  rollNo: string;
  enrollmentNo?: string;
  name: string;
  result: string;
  spi: number | null;
  cpi: number | null;
  offerCredit: number;
  earnCredit: number;
  subjects: ScorecardCourse[];
}

export interface ScorecardDataset {
  students: ScorecardRecord[];
}

export interface StudentRecord extends ScorecardRecord {
  enrollmentNo: string;
  fatherName: string;
  motherName: string;
  estimatedSpi: number;
  dueCredit: number;
  subjects: SubjectResult[];
  declarationDate: string | null;
  objectionDeadline: string | null;
  sourceFile: string;
}

export interface ResultsMeta {
  institute: string;
  program: string;
  semester: string;
  examination: string;
  sessionId: string;
  semesterId: string;
  rollRange: {
    start: string;
    end: string;
    expectedCount: number;
  };
  parsedCount: number;
  missingRolls: string[];
  declarationDate: string | null;
}

export interface ResultsDataset extends ScorecardDataset {
  meta: ResultsMeta;
  students: StudentRecord[];
}

export interface EnrichedStudent extends StudentRecord {
  spiRank: number | null;
  cpiRank: number | null;
  percentile: number | null;
  delta: number | null; // spi - cpi
  oCount: number;
  fCount: number;
  theoryAvg: number;
  labAvg: number;
  labVsTheory: number;
  consistencyStd: number;
  archetype: {
    title: string;
    subtitle: string;
    accent: 'indigo' | 'emerald' | 'amber' | 'sky' | 'rose' | 'zinc';
  };
  subjectMap: Record<string, SubjectResult>;
}

export interface SubjectStat {
  code: string;
  name: string;
  shortName: string;
  credits: number;
  isLab: boolean;
  avgGp: number;
  passRate: number;
  oCount: number;
  fCount: number;
  gradeCounts: Record<GradeLetter, number>;
  topStudents: EnrichedStudent[];
}

export interface SpiBucket {
  label: string;
  min: number;
  max: number;
  students: EnrichedStudent[];
}

export interface AwardCard {
  id: string;
  tag: string;
  title: string;
  metric: string;
  metricLabel: string;
  description: string;
  student: EnrichedStudent;
  accent: 'indigo' | 'emerald' | 'amber' | 'sky' | 'rose';
}

export interface RollBlockStat {
  label: string;
  range: string;
  count: number;
  passCount: number;
  passRate: number;
  avgSpi: number;
  oCount: number;
}

export interface BatchAnalytics {
  students: EnrichedStudent[];
  passedStudents: EnrichedStudent[];
  failedStudents: EnrichedStudent[];
  passRate: number;
  meanSpi: number;
  medianSpi: number;
  maxSpi: number;
  minSpi: number;
  meanCpi: number;
  medianCpi: number;
  maxCpi: number;
  totalCreditsEarned: number;
  totalOGrades: number;
  ninePointerCount: number;
  subjectStats: SubjectStat[];
  spiBuckets: SpiBucket[];
  awards: AwardCard[];
  correlations: Record<string, Record<string, number>>;
  rollBlocks: RollBlockStat[];
  gradeTotals: Record<GradeLetter, number>;
}
