import { useCallback, useEffect, useMemo, useState } from 'react';
import { GitCompare, X } from 'lucide-react';
import rawData from './data/results_data.json';
import { CommandPalette } from './components/CommandPalette';
import { CompareView } from './components/CompareView';
import { DeveloperCredit } from './components/DeveloperCredit';
import { DirectoryView } from './components/DirectoryView';
import { LabToolsView } from './components/LabToolsView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { RecapView } from './components/RecapView';
import { StudentModal } from './components/StudentModal';
import type { EnrichedStudent, ResultsDataset } from './types';
import { buildAnalytics } from './utils/analytics';

const dataset = rawData as ResultsDataset;

export function App() {
  const batch = useMemo(() => buildAnalytics(dataset), []);

  const [activeTab, setActiveTab] = useState<ActiveTab>('recap');
  const [selectedStudent, setSelectedStudent] = useState<EnrichedStudent | null>(null);
  const [compareRolls, setCompareRolls] = useState<string[]>([]);
  const [labRoll, setLabRoll] = useState<string>(batch.students[0].rollNo);
  const [commandOpen, setCommandOpen] = useState(false);

  // Sync URL hash on mount & hashchange for shareable links
  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (!hash) {
        setSelectedStudent(null);
        setActiveTab('recap');
        return;
      }
      if (hash === 'recap' || hash === 'directory' || hash === 'compare' || hash === 'lab') {
        setSelectedStudent(null);
        setActiveTab(hash);
      } else if (hash.startsWith('student/')) {
        const roll = hash.slice('student/'.length);
        const found = batch.students.find((s) => s.rollNo === roll);
        setSelectedStudent(found ?? null);
      } else if (hash.startsWith('compare/')) {
        const rolls = hash
          .slice('compare/'.length)
          .split(',')
          .filter((r) => batch.students.some((s) => s.rollNo === r))
          .slice(0, 4);
        if (rolls.length > 0) {
          setSelectedStudent(null);
          setCompareRolls(rolls);
          setActiveTab('compare');
        }
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [batch.students]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    window.location.hash = tab;
    window.scrollTo({ top: 0 });
  }, []);

  const handleSelectStudent = useCallback((student: EnrichedStudent) => {
    setSelectedStudent(student);
    window.location.hash = `student/${student.rollNo}`;
  }, []);

  const handleCloseStudent = useCallback(() => {
    setSelectedStudent(null);
    const target = activeTab === 'compare' && compareRolls.length
      ? `compare/${compareRolls.join(',')}`
      : activeTab;
    window.history.replaceState(null, '', `#${target}`);
  }, [activeTab, compareRolls]);

  const handleToggleCompare = useCallback((rollNo: string) => {
    setCompareRolls((prev) => {
      if (prev.includes(rollNo)) return prev.filter((r) => r !== rollNo);
      if (prev.length >= 4) return [...prev.slice(1), rollNo];
      return [...prev, rollNo];
    });
  }, []);

  const handleComparePair = useCallback((rolls: string[]) => {
    setSelectedStudent(null);
    setCompareRolls(rolls.slice(0, 4));
    setActiveTab('compare');
    window.location.hash = `compare/${rolls.slice(0, 4).join(',')}`;
    window.scrollTo({ top: 0 });
  }, []);

  const handleRandomBattle = useCallback(() => {
    const pool = batch.students;
    const i1 = Math.floor(Math.random() * pool.length);
    let i2 = Math.floor(Math.random() * pool.length);
    if (i2 === i1) i2 = (i1 + 1) % pool.length;
    handleComparePair([pool[i1].rollNo, pool[i2].rollNo]);
  }, [batch.students, handleComparePair]);

  const handleOpenLab = useCallback((rollNo: string) => {
    setSelectedStudent(null);
    setLabRoll(rollNo);
    setActiveTab('lab');
    window.location.hash = 'lab';
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        compareCount={compareRolls.length}
        onOpenCommand={() => setCommandOpen(true)}
      />

      <main className="flex-1">
        {activeTab === 'recap' && (
          <RecapView
            meta={dataset.meta}
            batch={batch}
            onSelectStudent={handleSelectStudent}
            onNavigate={handleSelectTab}
          />
        )}

        {activeTab === 'directory' && (
          <DirectoryView
            batch={batch}
            compareRolls={compareRolls}
            onToggleCompare={handleToggleCompare}
            onSelectStudent={handleSelectStudent}
          />
        )}

        {activeTab === 'compare' && (
          <CompareView
            batch={batch}
            compareRolls={compareRolls}
            onSetCompareRolls={setCompareRolls}
            onSelectStudent={handleSelectStudent}
          />
        )}

        {activeTab === 'lab' && (
          <LabToolsView
            key={labRoll}
            batch={batch}
            initialStudentRoll={labRoll}
            onSelectStudent={handleSelectStudent}
          />
        )}
      </main>

      {/* Floating Compare Tray when browsing directory/recap */}
      {activeTab !== 'compare' && compareRolls.length > 0 && (
        <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2">
          <GitCompare className="h-3.5 w-3.5 text-indigo-400" />
          <span className="font-mono text-xs text-copy">
            {compareRolls.length} selected
          </span>
          <button
            type="button"
            onClick={() => handleSelectTab('compare')}
            className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 font-mono text-micro font-semibold text-indigo-200 hover:bg-indigo-500/30"
          >
            Compare →
          </button>
          <button
            type="button"
            onClick={() => setCompareRolls([])}
            className="text-quiet hover:text-white"
            aria-label="Clear comparison"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <footer className="border-t border-line py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-4 px-4 pb-8 sm:px-6">
          <div className="text-sm text-copy">
            NIT Raipur · MCA Semester III
            <p className="mt-1 text-caption text-quiet">
              Provisional MIS results · {batch.students.length} of {dataset.meta.rollRange.expectedCount} records available
            </p>
          </div>
          <DeveloperCredit />
        </div>
      </footer>

      <StudentModal
        student={selectedStudent}
        batch={batch}
        compareRolls={compareRolls}
        onClose={handleCloseStudent}
        onSelectStudent={handleSelectStudent}
        onToggleCompare={handleToggleCompare}
        onCompareWith={handleComparePair}
        onOpenLab={handleOpenLab}
      />

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        students={batch.students}
        onSelectStudent={handleSelectStudent}
        onNavigate={handleSelectTab}
        onRandomBattle={handleRandomBattle}
      />
    </div>
  );
}

export default App;
