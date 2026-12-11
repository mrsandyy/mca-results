# MCA Semester III Results

Browse provisional NIT Raipur MCA Semester III results from the Autumn 2026 examination, compare scorecards, simulate grade changes, and download a personal Wrapped.

Developed by [MrSandy](https://mrsandy.in) · [@SandeepVisxnoi](https://www.instagram.com/SandeepVisxnoi/).

## Run locally

Use Node 24 and run:

```sh
npm ci
npm run dev
npm run lint
npm run build
```

## Host on GitHub Pages

Choose **GitHub Actions** under **Settings → Pages → Build and deployment → Source**. From **Actions**, open **Deploy to GitHub Pages** and choose **Run workflow**. The build uses relative asset URLs so it can also be served from a subdirectory on another static host.

The app bundles `src/data/results_data.json` in its client-side JavaScript. That file contains student names, roll numbers, enrollment numbers, and grades. Publish only a dataset you have permission to make public. GitHub Pages can be public even when the repository is private. [GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
