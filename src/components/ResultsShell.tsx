import { ArrowUpRight } from 'lucide-react';
import { DEVELOPER_INSTAGRAM, DEVELOPER_NAME, DEVELOPER_SITE } from '../credits';
import { OFFICIAL_RESULTS } from '../data/archive';

function Wordmark() {
  return (
    <a className="site-brand" href="#home" aria-label="NITRR Results home">
      <span className="site-mark" aria-hidden="true"><i /><i /><i /></span>
      <span>NITRR <b>Results</b></span>
    </a>
  );
}

export function ResultsHeader({ onHome }: { onHome: boolean }) {
  return (
    <header className="results-header">
      <div className="site-frame masthead">
        <Wordmark />
        <nav aria-label="Main navigation">
          <a href="#archive" aria-current={onHome ? 'page' : undefined}>Result archive</a>
          <a className="masthead-source" href={OFFICIAL_RESULTS}>Official results <ArrowUpRight aria-hidden="true" /></a>
        </nav>
      </div>
    </header>
  );
}

export function ResultsFooter() {
  return (
    <footer className="results-footer">
      <div className="site-frame footer-content">
        <Wordmark />
        <p>Independent archive. Check <a href={OFFICIAL_RESULTS}>NIT Raipur</a> for official records.</p>
        <p>Developed by <a href={'https://' + DEVELOPER_SITE}>{DEVELOPER_NAME}</a> <span aria-hidden="true">·</span>{' '}
          <a href={'https://www.instagram.com/' + DEVELOPER_INSTAGRAM + '/'}>@{DEVELOPER_INSTAGRAM}</a>
        </p>
      </div>
    </footer>
  );
}
