export type GradeLetter = 'O' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface SubjectResult {
  srNo: number;
  code: string;
  name: string;
  grade: GradeLetter;
  gradePoint: number;
  credits: number;
  standardCredits: number;
}

export interface StudentRecord {
  rollNo: string;
  enrollmentNo: string;
  name: string;
  result: 'PASS' | 'FAIL' | string;
  spi: number | null;
  cpi: number | null;
  estimatedSpi: number;
  offerCredit: number;
  earnCredit: number;
  dueCredit: number;
  subjects: SubjectResult[];
  declarationDate: string | null;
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

export interface ResultsDataset {
  meta: ResultsMeta;
  students: StudentRecord[];
}

export interface EnrichedStudent extends StudentRecord {
  spiRank: number | null;
  cpiRank: number | null;
  delta: number | null; // spi - cpi
  oCount: number;
  fCount: number;
  subjectMap: Record<string, SubjectResult>;
}

export interface SubjectStat {
  code: string;
  name: string;
  shortName: string;
  credits: number;
  avgGp: number;
  entryCount: number;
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
  title: string;
  metric: string;
  description: string;
  students: EnrichedStudent[];
}

export interface BatchAnalytics {
  students: EnrichedStudent[];
  passedStudents: EnrichedStudent[];
  failedStudents: EnrichedStudent[];
  passRate: number;
  meanSpi: number;
  medianSpi: number;
  meanCpi: number;
  ninePointerCount: number;
  subjectStats: SubjectStat[];
  spiBuckets: SpiBucket[];
  awards: AwardCard[];
  correlations: Record<string, Record<string, number>>;
  gradeTotals: Record<GradeLetter, number>;
}
