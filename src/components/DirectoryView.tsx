import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Search } from 'lucide-react';
import type { BatchAnalytics, ScorecardRecord } from '../types';
import { exportStudentsCsv } from '../utils/analytics';

const PAGE_SIZE = 15;

interface DirectoryViewProps {
  students: ScorecardRecord[];
  analytics: BatchAnalytics | null;
  compareRolls: string[];
  onToggleCompare: (rollNo: string) => void;
  onSelectStudent: (student: ScorecardRecord) => void;
}

const sortOptions = ['roll number', 'name', 'SPI', 'CPI'] as const;
type SortOption = (typeof sortOptions)[number];

function sortResults(a: ScorecardRecord, b: ScorecardRecord, sort: SortOption) {
  if (sort === 'name') return a.name.localeCompare(b.name);
  if (sort === 'SPI') return (b.spi ?? -1) - (a.spi ?? -1);
  if (sort === 'CPI') return (b.cpi ?? -1) - (a.cpi ?? -1);
  return a.rollNo.localeCompare(b.rollNo, undefined, { numeric: true });
}

export function DirectoryView({ students, analytics, compareRolls, onToggleCompare, onSelectStudent }: DirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('roll number');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const scrollArea = useRef<HTMLDivElement>(null);
  const search = query.trim().toLowerCase();
  const statuses = [...new Set(students.map((student) => student.result))].sort();
  const filtered = students
    .filter((student) => (
      (!status || student.result === status) && (
        student.rollNo.toLowerCase().includes(search)
        || student.enrollmentNo?.toLowerCase().includes(search)
        || search.split(/\s+/).every((word) => student.name.toLowerCase().includes(word))
      )
    ))
    .sort((a, b) => sortResults(a, b, sort) || a.rollNo.localeCompare(b.rollNo));
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const first = (page - 1) * PAGE_SIZE;
  const rows = filtered.slice(first, first + PAGE_SIZE);

  function exportResults() {
    if (!analytics) return;
    const byRoll = new Map(analytics.students.map((student) => [student.rollNo, student]));
    exportStudentsCsv(filtered.map((student) => byRoll.get(student.rollNo)!));
  }

  function showPage(nextPage: number) {
    setPage(nextPage);
    scrollArea.current?.scrollTo({ top: 0 });
    scrollArea.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <section className="cohort-directory" aria-labelledby="directory-heading">
      <div className="directory-heading">
        <h2 id="directory-heading">Student scorecards</h2>
        {analytics && (
          <button className="site-button" type="button" onClick={exportResults} disabled={!filtered.length}>
            <Download aria-hidden="true" /> Export CSV
          </button>
        )}
      </div>

      <div className="directory-controls">
        <div className="directory-query">
          <label htmlFor="directory-query">Find a student</label>
          <div className="directory-search">
            <Search aria-hidden="true" />
            <input id="directory-query" className="site-select" type="search" placeholder="Name or roll number" value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }} />
          </div>
        </div>
        <div>
          <label htmlFor="directory-status">Result status</label>
          <select id="directory-status" className="site-select" value={status}
            onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {statuses.map((value) => <option key={value}>{value}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="directory-sort">Sort by</label>
          <select id="directory-sort" className="site-select" value={sort}
            onChange={(event) => { setSort(event.target.value as SortOption); setPage(1); }}>
            {sortOptions.map((value) => <option key={value} value={value}>{value === 'roll number' ? 'Roll number' : value === 'name' ? 'Name' : value}</option>)}
          </select>
        </div>
      </div>

      <p className="directory-count" aria-live="polite">
        {filtered.length ? `Showing ${first + 1}–${first + rows.length} of ${filtered.length} scorecards` : 'No scorecards match these filters'}
      </p>

      {rows.length > 0 && (
        <>
          <div className="directory-scroll" ref={scrollArea} tabIndex={0} aria-label="Scrollable scorecard table">
            <table className="directory-table" aria-label="Student scorecards">
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Result</th>
                  <th scope="col">SPI</th>
                  <th scope="col">CPI</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((student) => {
                  const comparing = compareRolls.includes(student.rollNo);
                  return (
                    <tr key={student.rollNo}>
                      <th scope="row"><span>{student.name}</span><small>{student.rollNo}</small></th>
                      <td><small className="directory-mobile-label">Result</small><span className={'status-marker' + (student.result === 'PASS' ? ' is-pass' : student.result === 'FAIL' ? ' is-fail' : '')}>{student.result}</span></td>
                      <td><small className="directory-mobile-label">SPI</small>{student.spi?.toFixed(2) ?? '—'}</td>
                      <td><small className="directory-mobile-label">CPI</small>{student.cpi?.toFixed(2) ?? '—'}</td>
                      <td className="directory-actions">
                        <button className="site-button" type="button" aria-label={'View scorecard for ' + student.name}
                          onClick={() => onSelectStudent(student)}>View</button>
                        {analytics && (
                          <button className="site-button" type="button" aria-pressed={comparing} aria-label={'Compare ' + student.name}
                            onClick={() => onToggleCompare(student.rollNo)}>Compare</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {pageCount > 1 && (
            <div className="directory-pagination" aria-label="Scorecard pages">
              <button className="site-button" type="button" disabled={page === 1}
                onClick={() => showPage(page - 1)}>
                <ArrowLeft aria-hidden="true" /> Previous
              </button>
              <span>{page} / {pageCount}</span>
              <button className="site-button" type="button" disabled={page === pageCount}
                onClick={() => showPage(page + 1)}>
                Next <ArrowRight aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
