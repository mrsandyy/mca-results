# NIT Raipur Results

An independent exam results archive with student lookup and filters for program, department, admission batch and semester. The initial archive contains 109 MCA scorecards from the 2025 admission batch, Semester 3, Autumn 2026. The site links to [NIT Raipur’s examination results](https://www.nitrr.ac.in/results.php) for official records and additional coverage.

## Run locally

```sh
npm ci
npm run dev
```

Run `npm run build` for the static site and `npm run lint` to check the source.

## Add a release

1. Save the release’s normalized scorecards as a JSON file in `src/data`. Use the `ScorecardDataset` shape in `src/types.ts`. Keep roll numbers as strings. Use `null` for SPI or CPI when the source omits it.
2. Register the release in `src/data/archive.ts` with a unique slug, its program, admission year, semester, exam label, publication date and scorecard count. Add a department for programs with separate departmental releases. Add a roll range only when it covers every scorecard in the release.
3. Point the release’s `load` function at the JSON file using a dynamic import. The archive, search and direct scorecard links use the entry automatically. The original MCA cohort also includes its recap, comparison, simulator and Wrapped export.

Each entry represents one release. Use distinct slugs for different exam sessions, even when the program, batch and semester match.
