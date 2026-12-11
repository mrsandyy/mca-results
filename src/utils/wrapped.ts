import { DEVELOPER_INSTAGRAM, DEVELOPER_NAME, DEVELOPER_SITE } from '../credits';
import type { BatchAnalytics, EnrichedStudent } from '../types';
import { SHORT_SUBJECT_NAMES } from './analytics';

export async function downloadWrappedCardPng(student: EnrichedStudent, batch: BatchAnalytics) {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const tokens = getComputedStyle(document.documentElement);
  const ink = tokens.getPropertyValue('--color-ink');
  const quiet = tokens.getPropertyValue('--color-quiet');
  const accent = tokens.getPropertyValue('--color-accent');
  const line = tokens.getPropertyValue('--color-line');
  const sans = tokens.getPropertyValue('--font-sans');
  const mono = tokens.getPropertyValue('--font-mono');
  const left = 76;
  const right = 1004;
  const contentWidth = right - left;

  ctx.fillStyle = tokens.getPropertyValue('--color-canvas');
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = accent;
  ctx.fillRect(left, 72, 64, 6);

  ctx.fillStyle = quiet;
  ctx.font = `600 22px ${mono}`;
  ctx.fillText('NIT RAIPUR / MCA III / AUTUMN 2026', left, 123);
  ctx.fillStyle = accent;
  ctx.fillText('RESULT WRAPPED', left, 177);
  ctx.fillStyle = ink;
  ctx.font = `800 52px ${sans}`;
  ctx.fillText(student.name, left, 250, contentWidth);
  ctx.fillStyle = quiet;
  ctx.font = `500 23px ${mono}`;
  ctx.fillText(`Roll ${student.rollNo} · ${student.result} · ${student.earnCredit}/${student.offerCredit} credits earned`, left, 300);

  const metrics = [
    ['SEMESTER SPI', student.spi?.toFixed(2) ?? student.estimatedSpi.toFixed(2), student.spi === null ? 'Estimate from grades' : `Batch median ${batch.medianSpi.toFixed(2)}`],
    ['CUMULATIVE CPI', student.cpi?.toFixed(2) ?? '—', student.cpi === null ? 'Unavailable' : 'Through Semester III'],
    ['SEMESTER RANK', student.spiRank ? `#${student.spiRank}` : '—', student.spiRank ? `Of ${batch.passedStudents.length} passing results` : 'Unavailable'],
  ];
  metrics.forEach(([label, value, note], index) => {
    const x = left + index * 316;
    ctx.fillStyle = tokens.getPropertyValue('--color-surface');
    ctx.fillRect(x, 348, 296, 167);
    ctx.fillStyle = quiet;
    ctx.font = `600 20px ${mono}`;
    ctx.fillText(label, x + 20, 384);
    ctx.fillStyle = index === 0 ? accent : ink;
    ctx.font = `700 54px ${mono}`;
    ctx.fillText(value, x + 20, 449);
    ctx.fillStyle = quiet;
    ctx.font = `500 22px ${sans}`;
    ctx.fillText(note, x + 20, 486, 256);
  });

  ctx.fillStyle = quiet;
  ctx.font = `600 21px ${mono}`;
  ctx.fillText('COURSE', left, 590);
  ctx.fillText('GRADE / POINTS', 568, 590);
  ctx.textAlign = 'right';
  ctx.fillText('BATCH AVG / 10', right, 590);
  ctx.textAlign = 'left';

  student.subjects.forEach((subject, idx) => {
    const rowY = 616 + idx * 76;
    const average = batch.subjectStats.find((stat) => stat.code === subject.code)?.avgGp;
    ctx.fillStyle = line;
    ctx.fillRect(left, rowY, contentWidth, 1);
    ctx.fillStyle = ink;
    ctx.font = `600 29px ${sans}`;
    ctx.fillText(SHORT_SUBJECT_NAMES[subject.code] ?? subject.name, left, rowY + 49, 460);
    ctx.font = `600 26px ${mono}`;
    ctx.fillText(`${subject.grade} / ${subject.gradePoint}`, 568, rowY + 49);
    ctx.fillStyle = quiet;
    ctx.textAlign = 'right';
    ctx.fillText(average?.toFixed(2) ?? '—', right, rowY + 49);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = line;
  ctx.fillRect(left, 1177, contentWidth, 1);
  ctx.fillStyle = quiet;
  ctx.font = `500 21px ${sans}`;
  ctx.fillText('Provisional MIS data · Grade points are out of 10.', left, 1225);
  ctx.fillText(`Developed by ${DEVELOPER_NAME} · ${DEVELOPER_SITE} · @${DEVELOPER_INSTAGRAM}`, left, 1272, contentWidth);

  const link = document.createElement('a');
  link.download = `mca_wrapped_${student.rollNo}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
