import type { ResultsDataset, ScorecardDataset } from '../types';

export const OFFICIAL_RESULTS = 'https://www.nitrr.ac.in/results.php';

export const programs = [
  { id: 'btech', label: 'B.Tech', name: 'Bachelor of Technology' },
  { id: 'barch', label: 'B.Arch', name: 'Bachelor of Architecture' },
  { id: 'mca', label: 'MCA', name: 'Master of Computer Applications' },
  { id: 'mtech', label: 'M.Tech', name: 'Master of Technology' },
  { id: 'msc', label: 'M.Sc', name: 'Master of Science' },
  { id: 'phd', label: 'Ph.D.', name: 'Doctoral programs' },
] as const;

export type ProgramId = (typeof programs)[number]['id'];

interface CohortEntry {
  id: string;
  program: ProgramId;
  department?: string;
  batch: number;
  semester: number;
  exam: string;
  published: string;
  records: number;
  rollRange?: { start: string; end: string };
}

export type Cohort = CohortEntry & (
  | { tools: 'mca'; load: () => Promise<{ default: ResultsDataset }> }
  | { tools?: never; load: () => Promise<{ default: ScorecardDataset }> }
);

export const MCA_RECAP_ID = 'mca-2025-sem-3-autumn-2026';

const archiveEntries: Cohort[] = [
  {
    id: MCA_RECAP_ID,
    tools: 'mca',
    program: 'mca',
    batch: 2025,
    semester: 3,
    exam: 'Autumn 2026',
    published: '2026-12-11',
    records: 109,
    rollRange: { start: '25223001', end: '25223110' },
    load: () => import('./results_data.json') as Promise<{ default: ResultsDataset }>,
  },
];

export const cohorts = archiveEntries.sort((first, second) => second.published.localeCompare(first.published));

export const getProgram = (id: ProgramId) => programs.find((program) => program.id === id)!;

export function formatPublished(date: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(date));
}

export function cohortUrl(cohort: Cohort, tab = 'directory') {
  return `#cohort/${cohort.id}/${tab}`;
}

export function resultUrl(cohort: Cohort, roll: string) {
  return `#result/${cohort.id}/${encodeURIComponent(roll)}`;
}

export async function findResults(query: string) {
  const normalized = query.toLowerCase();
  const terms = normalized.split(/\s+/);
  const isRoll = /^\d+$/.test(query);
  const candidates = isRoll ? cohorts.filter(({ rollRange }) => (
    !rollRange || rollRange.start.length !== query.length || rollRange.end.length !== query.length
      || (query >= rollRange.start && query <= rollRange.end)
  )) : cohorts;

  const sources = await Promise.allSettled(candidates.map(async (cohort) => {
    const { default: dataset } = await cohort.load();
    return dataset.students.filter((student) => (
      student.rollNo.toLowerCase() === normalized
        || (!isRoll && terms.every((term) => student.name.toLowerCase().includes(term)))
    )).map((student) => ({ cohort, name: student.name, roll: student.rollNo }));
  }));
  return {
    matches: sources.flatMap((source) => source.status === 'fulfilled' ? source.value : []),
    incomplete: sources.some((source) => source.status === 'rejected'),
  };
}
