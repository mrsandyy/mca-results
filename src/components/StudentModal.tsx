import { useEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight, Download, X } from 'lucide-react';
import { type Cohort, cohortUrl, formatPublished, getProgram, OFFICIAL_RESULTS } from '../data/archive';
import type { BatchAnalytics, GradeLetter, ScorecardRecord } from '../types';
import { downloadWrappedCardPng, GRADE_BADGE_CLASSES } from '../utils/analytics';

interface StudentModalProps {
  cohort: Cohort | undefined;
  roll: string;
  student: ScorecardRecord | undefined;
  analytics: BatchAnalytics | null;
  loading: boolean;
  failed: boolean;
  onClose: () => void;
  onNavigate: (hash: string) => void;
}

export function StudentModal({ cohort, roll, student, analytics, loading, failed, onClose, onNavigate }: StudentModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previousFocus = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, []);

  const enriched = analytics?.students.find((record) => record.rollNo === roll);

  return (
    <dialog className="scorecard" ref={dialog} aria-labelledby="scorecard-heading" onCancel={(event) => {
      event.preventDefault();
      onClose();
    }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="scorecard-inner">
        <header className="scorecard-top">
          <span>Student scorecard</span>
          <button className="site-button scorecard-close" type="button" aria-label="Close scorecard" autoFocus onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </header>

        {cohort && student ? (
          <div className="scorecard-body">
            <div className="scorecard-identity">
              <div>
                <p>{getProgram(cohort.program).label} · {cohort.batch} batch · Semester {cohort.semester}</p>
                <h2 id="scorecard-heading">{student.name}</h2>
                <p className="scorecard-roll">Roll {student.rollNo} · {cohort.exam}</p>
              </div>
              <span className={'status-marker' + (student.result === 'PASS' ? ' is-pass' : student.result === 'FAIL' ? ' is-fail' : '')}>{student.result}</span>
            </div>
            <dl className="scorecard-metrics">
              <div><dt>Semester SPI</dt><dd>{student.spi?.toFixed(2) ?? '—'}</dd></div>
              <div><dt>Cumulative CPI</dt><dd>{student.cpi?.toFixed(2) ?? '—'}</dd></div>
              <div><dt>Credits earned</dt><dd>{student.earnCredit}<small> / {student.offerCredit}</small></dd></div>
            </dl>
            {student.spi === null && (
              <p className="scorecard-note">SPI and CPI are shown when published. A dash means the score is unavailable.</p>
            )}
            <section className="scorecard-courses" aria-labelledby="course-heading">
              <h3 id="course-heading">Course grades</h3>
              {student.subjects.length ? (
                <table>
                  <thead><tr><th scope="col">Course</th><th scope="col">Grade</th><th scope="col">Credits</th></tr></thead>
                  <tbody>
                    {student.subjects.map((subject) => (
                      <tr key={subject.srNo + '/' + subject.code}>
                        <th scope="row"><span>{subject.name}</span><small>{subject.code}</small></th>
                        <td><span className={'grade-chip ' + (Object.hasOwn(GRADE_BADGE_CLASSES, subject.grade)
                          ? GRADE_BADGE_CLASSES[subject.grade as GradeLetter] : '')}>{subject.grade}</span></td>
                        <td>{subject.credits}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="scorecard-note">No individual course grades were included in this release.</p>}
            </section>
            <div className="scorecard-actions">
              {enriched && analytics && (
                <button className="site-button" type="button" onClick={() => downloadWrappedCardPng(enriched, analytics)}>
                  <Download aria-hidden="true" /> Wrapped PNG
                </button>
              )}
              <a className="site-button" href={cohortUrl(cohort)} onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onNavigate(cohortUrl(cohort));
              }}>Cohort results <ArrowRight aria-hidden="true" /></a>
            </div>
            <p className="scorecard-note">Provisional result · {formatPublished(cohort.published)} · <a href={OFFICIAL_RESULTS}>Official results <ArrowUpRight aria-hidden="true" /></a></p>
          </div>
        ) : (
          <div className="scorecard-body scorecard-message" aria-live="polite">
            <h2 id="scorecard-heading">{loading ? 'Loading scorecard…' : failed ? 'Scorecard could not be loaded' : 'Scorecard unavailable'}</h2>
            {!loading && <p>{failed ? 'Try reloading this page or check the official results.' : 'This result could not be found in the archive.'}</p>}
            {!loading && <a className="site-button" href={OFFICIAL_RESULTS}>Official results <ArrowUpRight aria-hidden="true" /></a>}
          </div>
        )}
      </div>
    </dialog>
  );
}
