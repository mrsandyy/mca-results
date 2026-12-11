import { useCallback, useEffect, useMemo, useState } from 'react';
import { GitCompare, X } from 'lucide-react';
import rawData from './data/results_data.json';
import { DEVELOPER_INSTAGRAM, DEVELOPER_NAME, DEVELOPER_SITE } from './credits';
import { CommandPalette } from './components/CommandPalette';
import { CompareView } from './components/CompareView';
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
  const [compareRolls, setCompareRolls] = useState<string[]>(['25223068', '25223041']);
  const [labRoll, setLabRoll] = useState<string>('25223100');
  const [commandOpen, setCommandOpen] = useState(false);

  // Sync URL hash on mount & hashchange for shareable links
  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (!hash) return;
      if (hash === 'recap' || hash === 'directory' || hash === 'compare' || hash === 'lab') {
        setActiveTab(hash);
      } else if (hash.startsWith('student/')) {
        const roll = hash.slice('student/'.length);
        const found = batch.students.find((s) => s.rollNo === roll);
        if (found) setSelectedStudent(found);
      } else if (hash.startsWith('compare/')) {
        const rolls = hash
          .slice('compare/'.length)
          .split(',')
          .filter((r) => batch.students.some((s) => s.rollNo === r))
          .slice(0, 4);
        if (rolls.length > 0) {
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectStudent = useCallback((student: EnrichedStudent) => {
    setSelectedStudent(student);
    window.location.hash = `student/${student.rollNo}`;
  }, []);

  const handleCloseStudent = useCallback(() => {
    setSelectedStudent(null);
    window.location.hash = activeTab;
  }, [activeTab]);

  const handleToggleCompare = useCallback((rollNo: string) => {
    setCompareRolls((prev) => {
      if (prev.includes(rollNo)) return prev.filter((r) => r !== rollNo);
      if (prev.length >= 4) return [...prev.slice(1), rollNo];
      return [...prev, rollNo];
    });
  }, []);

  const handleComparePair = useCallback((rolls: string[]) => {
    setCompareRolls(rolls.slice(0, 4));
    setActiveTab('compare');
    window.location.hash = `compare/${rolls.slice(0, 4).join(',')}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRandomBattle = useCallback(() => {
    const pool = batch.students;
    const i1 = Math.floor(Math.random() * pool.length);
    let i2 = Math.floor(Math.random() * pool.length);
    if (i2 === i1) i2 = (i1 + 1) % pool.length;
    handleComparePair([pool[i1].rollNo, pool[i2].rollNo]);
  }, [batch.students, handleComparePair]);

  const handleOpenLab = useCallback((rollNo: string) => {
    setLabRoll(rollNo);
    setActiveTab('lab');
    window.location.hash = 'lab';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="ambient-backdrop architectural-grid min-h-screen flex flex-col">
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
            onComparePair={handleComparePair}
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
        <div className="fixed bottom-4 right-4 z-30 flex items-center gap-2 rounded-full border border-[#2E2E2E] bg-[#111111]/95 px-3.5 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.75)] backdrop-blur-md">
          <GitCompare className="h-3.5 w-3.5 text-indigo-400" />
          <span className="font-mono text-xs text-[#E5E5E5]">
            {compareRolls.length} queued
          </span>
          <button
            type="button"
            onClick={() => handleSelectTab('compare')}
            className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/30"
          >
            Compare →
          </button>
          <button
            type="button"
            onClick={() => setCompareRolls([])}
            className="text-[#666666] hover:text-white"
            title="Clear compare tray"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-[#262626] bg-[#0A0A0A]/90 py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 font-mono text-[11px] uppercase tracking-[0.1em] text-[#666666] sm:px-6">
          <div>
            <span>
              {dataset.meta.institute} · {dataset.meta.program} · {dataset.meta.semester}
            </span>
            <p className="mt-1.5 normal-case tracking-normal text-[#888888]">
              Developed by{' '}
              <a href={`https://${DEVELOPER_SITE}`} className="underline underline-offset-2 hover:text-[#E5E5E5]">
                {DEVELOPER_NAME}
              </a>
              {' · '}
              <a
                href={`https://www.instagram.com/${DEVELOPER_INSTAGRAM}/`}
                className="underline underline-offset-2 hover:text-[#E5E5E5]"
              >
                @{DEVELOPER_INSTAGRAM}
              </a>
            </p>
          </div>
          <span>
            109 PARSED ({dataset.meta.rollRange.start}–{dataset.meta.rollRange.end}) · PROVISIONAL
            MIS DATA
          </span>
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
