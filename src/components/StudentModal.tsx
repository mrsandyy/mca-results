import { useEffect, useRef } from 'react';
import { Download, X } from 'lucide-react';
import type { BatchAnalytics, EnrichedStudent } from '../types';
import { GRADE_BADGE_CLASSES } from '../utils/analytics';
import { downloadWrappedCardPng } from '../utils/wrapped';
import { DeveloperCredit } from './DeveloperCredit';

interface StudentModalProps {
  student: EnrichedStudent | null;
  batch: BatchAnalytics;
  compareRolls: string[];
  onClose: () => void;
  onSelectStudent: (student: EnrichedStudent) => void;
  onToggleCompare: (rollNo: string) => void;
  onCompareWith: (rolls: string[]) => void;
  onOpenLab: (rollNo: string) => void;
}

export function StudentModal({
  student,
  batch,
  compareRolls,
  onClose,
  onSelectStudent,
  onToggleCompare,
  onCompareWith,
  onOpenLab,
}: StudentModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = Boolean(student);
  const roll = student?.rollNo;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  useEffect(() => {
    if (roll) dialogRef.current?.scrollTo({ top: 0 });
  }, [roll]);

  if (!student) return null;

  const inCompare = compareRolls.includes(student.rollNo);
  const ordered = batch.passedStudents
    .filter((result) => result.spiRank !== null)
    .sort((a, b) => a.spiRank! - b.spiRank!);
  const place = ordered.findIndex((result) => result.rollNo === student.rollNo);
  const nearby = place < 0 ? [] : [ordered[place - 1], ordered[place + 1]].filter(Boolean);
  const metrics = [
    {
      label: 'Semester SPI',
      value: student.spi?.toFixed(2) ?? student.estimatedSpi.toFixed(2),
      note: student.spi === null ? 'Estimate from course grades' : `Batch median ${batch.medianSpi.toFixed(2)}`,
    },
    {
      label: 'Cumulative CPI',
      value: student.cpi?.toFixed(2) ?? '—',
      note: student.cpi === null ? 'Unavailable' : 'Through Semester III',
    },
    {
      label: 'Semester rank',
      value: student.spiRank === null ? '—' : `#${student.spiRank}`,
      note: student.spiRank === null ? 'Unavailable' : `Of ${ordered.length} passing results`,
    },
    {
      label: 'Credits earned',
      value: `${student.earnCredit}/${student.offerCredit}`,
      note: student.dueCredit ? `${student.dueCredit} still due` : 'All semester credits earned',
    },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="result-name"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto overscroll-contain border border-edge bg-canvas text-ink backdrop:bg-black/75"
    >
      <article>
        <div className="sticky top-0 z-10 flex min-h-tap items-center justify-between gap-2 border-b border-line bg-canvas px-4 sm:px-6">
          <p className="font-mono text-caption text-copy">RESULT · {student.rollNo}</p>
          <button type="button" autoFocus onClick={onClose} aria-label="Close result" className="grid size-tap place-items-center text-quiet hover:text-ink">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="space-y-6 p-4 sm:p-6">
          <header>
            <div className="flex items-start justify-between gap-3">
              <h2 id="result-name" className="text-2xl font-bold tracking-tight sm:text-3xl">{student.name}</h2>
              <span className={`border border-line px-2 py-1 font-mono text-caption ${student.result === 'PASS' ? 'text-emerald-300' : 'text-rose-300'}`}>
                {student.result}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void downloadWrappedCardPng(student, batch)}
                className="inline-flex min-h-tap items-center gap-2 bg-accent px-3 text-sm font-bold text-canvas hover:bg-ink"
              >
                <Download className="h-4 w-4" aria-hidden /> Download Wrapped
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(student.rollNo)}
                aria-pressed={inCompare}
                className="min-h-tap border border-edge px-3 text-sm text-copy hover:text-accent"
              >
                {inCompare ? 'Added to compare' : 'Add to compare'}
              </button>
              <button
                type="button"
                onClick={() => onOpenLab(student.rollNo)}
                className="min-h-tap border border-edge px-3 text-sm text-copy hover:text-accent"
              >
                Simulate grades
              </button>
            </div>
          </header>

          <dl className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="bg-surface p-3">
                <dt className="text-caption font-semibold text-copy">{metric.label}</dt>
                <dd className="mt-1 font-mono-num text-2xl font-bold text-accent">{metric.value}</dd>
                <dd className="mt-1 text-caption text-quiet">{metric.note}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="course-title">
            <h3 id="course-title" className="text-xl font-bold">Course grades</h3>
            <p className="mt-1 text-sm text-quiet">
              Points are out of 10. The line on each bar marks the batch average for that course.
            </p>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {student.subjects.map((subject) => {
                const average = batch.subjectStats.find((stat) => stat.code === subject.code)?.avgGp;
                return (
                  <li key={subject.code} className="grid grid-cols-[1fr_auto] items-center gap-2 py-3 sm:grid-cols-[1fr_1fr_auto] sm:gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{subject.name}</p>
                      <p className="text-caption text-quiet">{subject.credits} of {subject.standardCredits} credits</p>
                    </div>
                    <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
                      <div className="relative h-2 bg-raised" aria-hidden="true">
                        <div className={`h-full ${subject.grade === 'F' ? 'bg-rose-400' : 'bg-accent'}`} style={{ width: `${subject.gradePoint * 10}%` }} />
                        {average !== undefined && <div className="absolute top-0 h-full w-0.5 bg-ink" style={{ left: `min(${average * 10}%, calc(100% - 2px))` }} />}
                      </div>
                      <p className="mt-1 text-caption text-quiet">Batch average {average?.toFixed(2) ?? '—'}</p>
                    </div>
                    <span className={`justify-self-end border px-2 py-1 font-mono text-caption font-bold ${GRADE_BADGE_CLASSES[subject.grade]}`}>
                      {subject.grade} · {subject.gradePoint}/10
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {nearby.length > 0 && (
            <section aria-labelledby="nearby-title">
              <h3 id="nearby-title" className="text-base font-bold">Nearby semester scores</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {nearby.map((result) => (
                  <li key={result.rollNo} className="flex items-center justify-between gap-2 border border-line bg-surface px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{result.name}</p>
                      <p className="text-caption text-quiet">SPI {result.spi?.toFixed(2)} · Rank #{result.spiRank}</p>
                      <button type="button" onClick={() => onSelectStudent(result)} className="result-action min-h-8 text-caption">View result ↗</button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCompareWith([student.rollNo, result.rollNo])}
                      className="min-h-tap border border-edge px-2 text-caption hover:text-accent"
                    >
                      Compare
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <footer className="border-t border-line pt-3">
            <DeveloperCredit />
          </footer>
        </div>
      </article>
    </dialog>
  );
}
