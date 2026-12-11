import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { cohortUrl, cohorts, formatPublished, getProgram, OFFICIAL_RESULTS, programs, type ProgramId } from '../data/archive';

const counts = new Map(programs.map(({ id }) => [id, cohorts.filter((cohort) => cohort.program === id).length]));
const yearOrder = (a: number, b: number) => b - a;
const semesterOrder = (a: number, b: number) => a - b;

export function ResultArchive() {
  const [program, setProgram] = useState<ProgramId | ''>('');
  const [department, setDepartment] = useState('');
  const [batch, setBatch] = useState('');
  const [semester, setSemester] = useState('');
  const currentProgram = program ? getProgram(program) : null;
  const programCohorts = cohorts.filter((cohort) => !program || cohort.program === program);
  const departments = [...new Set(programCohorts.flatMap((cohort) => cohort.department ? [cohort.department] : []))].sort();
  const branchCohorts = programCohorts.filter((cohort) => !department || cohort.department === department);
  const batches = [...new Set(branchCohorts.map((cohort) => cohort.batch))].sort(yearOrder);
  const semesters = [...new Set(branchCohorts.map((cohort) => cohort.semester))].sort(semesterOrder);
  const visible = branchCohorts.filter((cohort) => (
    (!batch || cohort.batch === Number(batch)) && (!semester || cohort.semester === Number(semester))
  ));

  function resetFilters() {
    setBatch('');
    setSemester('');
  }

  function selectProgram(id: ProgramId | '') {
    setProgram(id);
    setDepartment('');
    resetFilters();
  }

  return (
    <section className="result-archive" id="archive" aria-labelledby="archive-heading">
      <div className="archive-heading">
        <div>
          <h2 id="archive-heading">Result archive</h2>
          <p>Browse exam releases by program, admission batch and semester.</p>
        </div>
        <p className="archive-coverage">
          <span aria-hidden="true" /> {cohorts.length} {cohorts.length === 1 ? 'cohort' : 'cohorts'} indexed
        </p>
      </div>

      <div className="archive-layout">
        <div className="archive-programs" aria-label="Filter by program" role="group">
          <p>Programs</p>
          <button type="button" aria-pressed={!program} onClick={() => selectProgram('')}>
            <span>All programs</span><small>{cohorts.length}</small>
          </button>
          {programs.map(({ id, label, name }) => (
            <button type="button" key={id} aria-pressed={program === id} onClick={() => selectProgram(id)} title={name}>
              <span>{label}</span><small aria-label={counts.get(id) + ' indexed cohorts'}>{counts.get(id)}</small>
            </button>
          ))}
        </div>

        <div className="archive-catalog">
          <div className="archive-filters">
            <div className="archive-filter archive-program-select">
              <label htmlFor="archive-program">Program</label>
              <select className="site-select" id="archive-program" value={program} onChange={(event) => selectProgram(event.target.value as ProgramId | '')}>
                <option value="">All programs</option>
                {programs.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            {departments.length > 0 && (
              <div className="archive-filter archive-department-select">
                <label htmlFor="archive-department">Department</label>
                <select className="site-select" id="archive-department" value={department} onChange={(event) => {
                  setDepartment(event.target.value);
                  resetFilters();
                }}>
                  <option value="">All departments</option>
                  {departments.map((value) => <option key={value}>{value}</option>)}
                </select>
              </div>
            )}
            <div className="archive-filter">
              <label htmlFor="archive-batch">Admission batch</label>
              <select className="site-select" id="archive-batch" value={batch} disabled={!batches.length} onChange={(event) => setBatch(event.target.value)}>
                <option value="">All batches</option>
                {batches.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </div>
            <div className="archive-filter">
              <label htmlFor="archive-semester">Semester</label>
              <select className="site-select" id="archive-semester" value={semester} disabled={!semesters.length} onChange={(event) => setSemester(event.target.value)}>
                <option value="">All semesters</option>
                {semesters.map((value) => <option key={value} value={value}>Semester {value}</option>)}
              </select>
            </div>
            {(department || batch || semester) && (
              <button className="archive-reset" type="button" onClick={() => { setDepartment(''); resetFilters(); }}>Clear filters</button>
            )}
          </div>

          <div className="archive-results" aria-live="polite">
            <div className="archive-results-heading">
              <h3>{currentProgram ? currentProgram.label + ' releases' : 'Exam releases'}</h3>
              <span>{visible.length} {visible.length === 1 ? 'release' : 'releases'}</span>
            </div>
            {visible.length > 0 ? (
              <ul>
                {visible.map((cohort) => (
                  <li key={cohort.id}>
                    <a className="release-row" href={cohortUrl(cohort)}>
                      <span className="release-identity">
                        <span className="release-code">{getProgram(cohort.program).label}</span>
                        <span>
                          <b>{cohort.exam}</b>
                          <small>{[cohort.department ?? getProgram(cohort.program).name, cohort.batch + ' batch', 'Semester ' + cohort.semester].join(' · ')}</small>
                        </span>
                      </span>
                      <span className="release-published">
                        <time dateTime={cohort.published}>{formatPublished(cohort.published)}</time>
                        <small>{cohort.records} scorecards</small>
                      </span>
                      <span className="release-action">View results <ArrowRight aria-hidden="true" /></span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="archive-empty">
                <Search aria-hidden="true" />
                <div>
                  <h4>{programCohorts.length ? 'No releases match these filters' : 'No ' + (currentProgram?.label ?? 'exam') + ' releases in the archive yet'}</h4>
                  <p>{programCohorts.length ? 'Clear a filter to see other archived releases.' : 'Check the institute’s results page for current and past releases.'}</p>
                  {!programCohorts.length && <a href={OFFICIAL_RESULTS}>Official results <ArrowUpRight aria-hidden="true" /></a>}
                </div>
              </div>
            )}
          </div>
          <p className="archive-note">Results are provisional. Refer to <a href={OFFICIAL_RESULTS}>NIT Raipur’s examination results <ArrowUpRight aria-hidden="true" /></a> for the official record.</p>
        </div>
      </div>
    </section>
  );
}
