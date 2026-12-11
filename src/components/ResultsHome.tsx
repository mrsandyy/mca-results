import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search } from 'lucide-react';
import { findResults, getProgram, OFFICIAL_RESULTS, type Cohort } from '../data/archive';

interface ResultsHomeProps {
  onOpenResult: (cohort: Cohort, roll: string) => void;
}

type LookupResult = Awaited<ReturnType<typeof findResults>>;

export function ResultsHome({ onOpenResult }: ResultsHomeProps) {
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [result, setResult] = useState<LookupResult | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => () => { request.current++; }, []);

  async function search() {
    const term = query.trim();
    if (term.length < 2) {
      input.current?.focus();
      return;
    }
    const version = ++request.current;
    setSubmitted(term);
    setResult(null);
    setPending(true);
    const next = await findResults(term);
    if (version !== request.current) return;
    setResult(next);
    setPending(false);
    if (next.matches.length === 1 && next.matches[0].roll.toLowerCase() === term.toLowerCase() && !next.incomplete) {
      const [match] = next.matches;
      onOpenResult(match.cohort, match.roll);
    }
  }

  return (
    <section className="results-hero" aria-labelledby="home-heading">
      <div className="results-intro">
        <p className="site-kicker"><span aria-hidden="true" /> National Institute of Technology Raipur</p>
        <h1 id="home-heading">NIT Raipur <strong>Results<span>.</span></strong></h1>
        <p className="results-intro-copy">Find your scorecard or browse exam results by program, batch and semester.</p>
      </div>

      <div className="lookup-panel" id="lookup">
        <div className="lookup-heading">
          <span className="lookup-symbol"><Search aria-hidden="true" /></span>
          <h2>Find your result</h2>
          <kbd className="lookup-shortcut" aria-label="Control or Command K">Ctrl K</kbd>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void search(); }}>
          <label htmlFor="result-query">Roll number or student name</label>
          <div className="lookup-controls">
            <input
              ref={input}
              id="result-query"
              type="search"
              placeholder="Roll no. or name"
              autoComplete="off"
              minLength={2}
              required
              value={query}
              onChange={(event) => {
                request.current++;
                setQuery(event.target.value);
                setPending(false);
                setResult(null);
              }}
            />
            <button className="site-button site-button-primary" type="submit" disabled={pending}>
              Search <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </form>
        <div className="lookup-feedback" aria-live="polite">
          {pending && <p>Searching the archive…</p>}
          {result && (
            <>
              {result.incomplete && <p>Some cohorts could not be loaded. Search again or check the official results.</p>}
              {result.matches.length === 0 && !result.incomplete && (
                <p>No archived result for “{submitted}”. Check your details or try the official results.</p>
              )}
              {result.matches.length > 0 && (
                <>
                  <p>{result.matches.length > 12
                    ? 'Showing the first 12 matches. Enter a full name or roll number to narrow the search.'
                    : result.matches.length === 1 ? '1 matching scorecard' : result.matches.length + ' matching scorecards'}</p>
                  <ul className="lookup-matches">
                    {result.matches.slice(0, 12).map(({ cohort, roll, name }) => (
                      <li key={cohort.id + '/' + roll}>
                        <button type="button" onClick={() => onOpenResult(cohort, roll)}>
                          <span>
                            <b>{name}</b>
                            <small>{roll} · {getProgram(cohort.program).label} · {cohort.batch} batch · Sem {cohort.semester} · {cohort.exam}</small>
                          </span>
                          <ArrowRight aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </div>
        <div className="lookup-source">
          <span>Looking for another result?</span>
          <a href={OFFICIAL_RESULTS}>Official results <ArrowUpRight aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}
