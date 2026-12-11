import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CompareView } from './components/CompareView';
import { DirectoryView } from './components/DirectoryView';
import { LabToolsView } from './components/LabToolsView';
import { RecapView } from './components/RecapView';
import { ResultArchive } from './components/ResultArchive';
import { ResultsHome } from './components/ResultsHome';
import { ResultsFooter, ResultsHeader } from './components/ResultsShell';
import { StudentModal } from './components/StudentModal';
import { cohortUrl, cohorts, formatPublished, getProgram, MCA_RECAP_ID, OFFICIAL_RESULTS, resultUrl, type Cohort } from './data/archive';
import type { BatchAnalytics, ResultsMeta, ScorecardDataset, ScorecardRecord } from './types';
import { buildAnalytics } from './utils/analytics';
import './App.css';

const tabs = [
  { id: 'directory', label: 'Scorecards' },
  { id: 'recap', label: 'Cohort recap' },
  { id: 'compare', label: 'Compare' },
  { id: 'lab', label: 'Simulator' },
] as const;
type Tab = (typeof tabs)[number]['id'];

function getTab(value: string | undefined): Tab {
  return tabs.find((tab) => tab.id === value)?.id ?? 'directory';
}

function readRoute() {
  const hash = window.location.hash || '#home';
  const returnTo = window.history.state?.resultsReturnTo;
  return { hash, returnTo: typeof returnTo === 'string' ? returnTo : null };
}

function parsePage(hash: string) {
  const [path, search] = hash.slice(1).split('?');
  const [section, id, tabId] = path.split('/');
  const params = new URLSearchParams(search);
  if (section === 'cohort') return { id, tab: getTab(tabId), params };
  if (tabs.some((tab) => tab.id === section)) {
    if (section === 'compare' && id) params.set('rolls', id);
    return { id: MCA_RECAP_ID, tab: getTab(section), params };
  }
  return { id: null, tab: 'directory' as const, params };
}

function parseScorecard(hash: string) {
  const [section, id, roll] = hash.slice(1).split('/');
  if (section !== 'result' && section !== 'student') return null;
  try {
    return section === 'student' ? { id: MCA_RECAP_ID, roll: decodeURIComponent(id ?? '') }
      : { id, roll: decodeURIComponent(roll ?? '') };
  } catch {
    return { id, roll: '' };
  }
}

function comparisonUrl(cohort: Cohort, rolls: string[]) {
  const hash = cohortUrl(cohort, 'compare');
  return rolls.length ? hash + '?rolls=' + rolls.map(encodeURIComponent).join(',') : hash;
}

function linkedComparison(location: ReturnType<typeof readRoute>) {
  const rolls = parsePage(location.returnTo ?? location.hash).params.get('rolls');
  return rolls === null ? null : [...new Set(rolls.split(',').filter(Boolean))].slice(0, 4);
}

interface CohortContent {
  dataset: ScorecardDataset;
  recap: { meta: ResultsMeta; analytics: BatchAnalytics } | null;
}

async function loadContent(cohort: Cohort): Promise<CohortContent> {
  if (cohort.tools === 'mca') {
    const { default: dataset } = await cohort.load();
    return { dataset, recap: { meta: dataset.meta, analytics: buildAnalytics(dataset) } };
  }
  const { default: dataset } = await cohort.load();
  return { dataset, recap: null };
}

type LoadedCohort = { id: string; content: CohortContent | null };

function useDataset(id: string | undefined) {
  const [loaded, setLoaded] = useState<LoadedCohort | null>(null);
  useEffect(() => {
    const cohort = cohorts.find((entry) => entry.id === id);
    if (!cohort) return;
    let active = true;
    loadContent(cohort).then(
      (content) => { if (active) setLoaded({ id: cohort.id, content }); },
      () => { if (active) setLoaded({ id: cohort.id, content: null }); },
    );
    return () => { active = false; };
  }, [id]);
  return loaded?.id === id ? loaded : null;
}

export default function App() {
  const [location, setLocation] = useState(readRoute);
  const [compareRolls, setCompareRolls] = useState(() => linkedComparison(readRoute()) ?? []);
  const scorecard = parseScorecard(location.hash);
  const pageHash = scorecard ? location.returnTo ?? '#home' : location.hash;
  const pagePath = pageHash.split('?')[0];
  const page = parsePage(pageHash);
  const activeCohort = cohorts.find((entry) => entry.id === page.id);
  const scorecardCohort = cohorts.find((entry) => entry.id === scorecard?.id);
  const dataset = useDataset(activeCohort?.id);
  const scorecardDataset = useDataset(scorecardCohort?.id === activeCohort?.id ? undefined : scorecardCohort?.id);
  const activeHasTools = activeCohort?.tools === 'mca';
  const currentTab = activeHasTools ? page.tab : 'directory';
  const activeData = dataset?.content;
  const analytics = activeData?.recap?.analytics ?? null;
  const modalData = scorecardCohort?.id === activeCohort?.id ? dataset : scorecardDataset;
  const shownRolls = compareRolls.filter((roll) => analytics?.students.some((student) => student.rollNo === roll));

  useEffect(() => {
    function sync() {
      const next = readRoute();
      const linked = linkedComparison(next);
      if (linked) setCompareRolls(linked);
      setLocation(next);
    }
    function lookup(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      const input = document.getElementById('result-query');
      if (input) input.focus();
      else window.location.hash = 'lookup';
    }
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    window.addEventListener('keydown', lookup);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('keydown', lookup);
    };
  }, []);

  useEffect(() => {
    if (pagePath === '#archive') {
      document.getElementById('archive')?.scrollIntoView({ block: 'start' });
    } else if (pagePath === '#lookup') {
      document.getElementById('result-query')?.focus();
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [pagePath]);

  function openScorecard(cohort: Cohort, roll: string) {
    window.history.pushState({ resultsReturnTo: pageHash }, '', resultUrl(cohort, roll));
    setLocation(readRoute());
  }

  function closeScorecard() {
    if (location.returnTo) {
      window.history.back();
    } else {
      window.history.replaceState(null, '', '#home');
      setLocation(readRoute());
    }
  }

  function navigateFromScorecard(hash: string) {
    window.history.replaceState(null, '', hash);
    setLocation(readRoute());
  }

  function showStudent(student: ScorecardRecord) {
    if (activeCohort) openScorecard(activeCohort, student.rollNo);
  }

  function updateComparison(rolls: string[]) {
    if (!activeCohort) return;
    setCompareRolls(rolls);
    if (currentTab === 'compare') {
      window.history.replaceState(null, '', comparisonUrl(activeCohort, rolls));
      setLocation(readRoute());
    }
  }

  return (
    <div className="results-site" id="home">
      <ResultsHeader onHome={!page.id} />
      <main className="site-frame">
        {!page.id ? (
          <>
            <ResultsHome onOpenResult={openScorecard} />
            <ResultArchive />
          </>
        ) : !activeCohort ? (
          <section className="cohort-heading">
            <a className="cohort-back" href="#archive"><ArrowLeft aria-hidden="true" /> Result archive</a>
            <h1>Release unavailable</h1>
            <p>This cohort could not be found in the archive.</p>
          </section>
        ) : (
          <div key={activeCohort.id}>
            <section className="cohort-heading" aria-labelledby="cohort-title">
              <a className="cohort-back" href="#archive"><ArrowLeft aria-hidden="true" /> Result archive</a>
              <div className="cohort-heading-content">
                <div>
                  <p className="site-kicker"><span aria-hidden="true" /> {activeCohort.department ?? getProgram(activeCohort.program).name}</p>
                  <h1 id="cohort-title">{getProgram(activeCohort.program).label} <strong>Semester {activeCohort.semester}</strong></h1>
                  <p>{activeCohort.batch} admission batch · {activeCohort.exam}</p>
                </div>
                <dl className="cohort-meta">
                  <div><dt>Published</dt><dd><time dateTime={activeCohort.published}>{formatPublished(activeCohort.published)}</time></dd></div>
                  <div><dt>Scorecards</dt><dd>{activeData?.dataset.students.length ?? activeCohort.records}</dd></div>
                </dl>
              </div>
              {activeHasTools && (
                <nav className="cohort-tabs" aria-label="Cohort tools">
                  {tabs.map(({ id, label }) => (
                    <a key={id} href={id === 'compare' ? comparisonUrl(activeCohort, shownRolls) : cohortUrl(activeCohort, id)}
                      aria-current={currentTab === id ? 'page' : undefined}>
                      {label}{id === 'compare' && shownRolls.length > 0 && <span>{shownRolls.length}</span>}
                    </a>
                  ))}
                </nav>
              )}
            </section>

            {!activeData ? (
              <p className="cohort-message" role="status">{dataset ? 'This release could not be loaded. ' : 'Loading scorecards…'}
                {dataset && <a href={OFFICIAL_RESULTS}>Check the official results.</a>}
              </p>
            ) : currentTab === 'directory' || !analytics ? (
              <DirectoryView students={activeData.dataset.students} analytics={analytics} compareRolls={shownRolls}
                onSelectStudent={showStudent} onToggleCompare={(roll) => updateComparison(shownRolls.includes(roll)
                  ? shownRolls.filter((value) => value !== roll) : [...shownRolls.slice(-3), roll])} />
            ) : (
              <div className="cohort-legacy">
                {currentTab === 'recap' && activeData.recap && <RecapView meta={activeData.recap.meta}
                  batch={analytics} onSelectStudent={showStudent} />}
                {currentTab === 'compare' && <CompareView batch={analytics} compareRolls={shownRolls}
                  onSetCompareRolls={updateComparison} onSelectStudent={showStudent} />}
                {currentTab === 'lab' && <LabToolsView key={page.params.get('roll') ?? 'lab'} batch={analytics}
                  initialStudentRoll={page.params.get('roll') ?? undefined} onSelectStudent={showStudent} />}
              </div>
            )}
          </div>
        )}
      </main>
      <ResultsFooter />
      {scorecard && <StudentModal cohort={scorecardCohort} roll={scorecard.roll} analytics={modalData?.content?.recap?.analytics ?? null}
        student={modalData?.content?.dataset.students.find((student) => student.rollNo === scorecard.roll)}
        loading={Boolean(scorecardCohort && !modalData)} failed={Boolean(modalData && !modalData.content)}
        onClose={closeScorecard} onNavigate={navigateFromScorecard} />}
    </div>
  );
}
