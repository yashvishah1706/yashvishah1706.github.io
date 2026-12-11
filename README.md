# Yashvi Shah · Portfolio

A self-updating portfolio site built with Next.js, Tailwind CSS, shadcn/ui and [Magic UI](https://magicui.design/) (based on Dillion Verma's MIT-licensed [portfolio template](https://github.com/magicuidesign/portfolio)). It is exported as a static site and deployed to GitHub Pages by GitHub Actions.

All content lives in `data/*.json`. You never need to touch the React code to update the site.

## What runs on its own

| Trigger | What happens |
|---|---|
| Push to `main` | Syncs your GitHub repos, rebuilds, runs quality checks, deploys |
| Every day (10:17 UTC) | Same as above, so new pushes and repos show up without you touching anything |
| A visitor opens the page | The page asks GitHub for your latest repos and shows any brand-new ones and fresh "updated" times |
| Pull request | Builds and checks only (no deploy) |
| "Run workflow" in the Actions tab | Manual rebuild |

What the automation does with your repos:
- **Project cards link to code only when the repo really exists.** Each project in `data/projects.json` has a `repo` name. Once you push a repo with that name, the card gets a "Code" link, last-updated date and stars automatically. Until then it says "Code available on request".
- **Tag any repo with the topic `portfolio`** (repo page → ⚙ next to About → Topics) and it becomes a project card on the next build.
- **Everything else** appears under "Recent code" (newest 12), with a language breakdown across all repos. List repo names in `hideRepos` in `profile.json` to keep them off the page.
- **A repo with a website** (the "Website" field on GitHub) gets a "Live" link on its card.
- **Quality gate** (`scripts/check.mjs`): blocks a deploy if a project is missing fields, fewer than 2 of its 3 highlights carry a number, or an em-dash slipped in; warns on dead links.

## How it's built

`scripts/prepare.mjs` turns `data/*.json` and the GitHub snapshot into `src/generated/site.json` (project cards matched to repos, language mix, and the digital twin's answers). `next build` then renders the page into `out/`, which GitHub Pages serves. `npm run build` runs both steps.

## Setup (about 5 minutes)

1. Create a new public repo on GitHub named exactly **`yashvishah1706.github.io`**.
2. Upload everything in this folder to it (including the hidden `.github` folder), on the `main` branch.
3. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Settings → Actions → General → Workflow permissions → Read and write**, then save.
5. Open the **Actions** tab and run "Build and deploy portfolio" once (or just push any change).

The site goes live at **https://yashvishah1706.github.io/**.

## The digital twin (chat)

The "Interview my digital twin" button opens a chat that answers recruiters' questions in first person. It runs entirely in the visitor's browser: no API key, no server, no cost.

- It is **not a language model**. It matches the question to facts built from `data/profile.json` and `data/projects.json`, so it can only say what you have already approved. When it doesn't know, it says so and points to LinkedIn.
- Every project, job, skill, degree, certification and award becomes an answer automatically. Add a project to `projects.json` and the twin can talk about it on the next build.
- "Do you know X?" answers list the projects that use X, and say plainly when something isn't on your list.
- `data/twin.json` holds the hand-written answers (about, looking for, availability, contact, site, "why synthetic data"), the starter questions and the shortcut pills. Edit the wording there.
- Work authorization, salary and relocation questions get a neutral "message me directly" answer. The quality gate fails the build if a twin answer mentions visa, sponsorship, salary or dollar amounts, so private job-search details can't leak by accident.

## Editing

- **Your details, experience, stats, skills, certifications:** `data/profile.json`
- **Projects:** `data/projects.json` (3 highlights each, at least 2 with a number; set `"featured": true` to sort it first, `"simulated": true` to show the "test data" badge). The first 6 show by default, with a "Show all" button.
- **Resume download button:** drop your PDF in `public/` as `resume.pdf`. A Resume button appears in the header and the dock automatically. Any file in `public/` is published as-is.
- **Photo:** drop `me.jpg` (or `.png`/`.webp`) in `public/` and it replaces the "YS" initials circle automatically.
- **Email:** fill in `"email"` in `profile.json` to add "Copy email" and "Email" buttons (left blank by default so it isn't scraped).
- **Custom domain:** add a `CNAME` file containing your domain to `public/`, and update `siteUrl`.

Preview locally: `npm install`, then `npm run dev` and open http://localhost:3000.

## Optional: rebuild the instant you push to any project repo

The daily refresh is usually enough. For instant updates, create a fine-grained token with "Contents: read and write" on `yashvishah1706.github.io`, save it as a secret `PORTFOLIO_TOKEN` in the project repo, and add `.github/workflows/notify-portfolio.yml` there:

```yaml
name: Notify portfolio
on: { push: { branches: [main] } }
jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -s -X POST -H "Authorization: Bearer ${{ secrets.PORTFOLIO_TOKEN }}" \
            -H "Accept: application/vnd.github+json" \
            https://api.github.com/repos/yashvishah1706/yashvishah1706.github.io/dispatches \
            -d '{"event_type":"refresh"}'
```

## Case studies

Each project card can show a "Case study" section. To add one, give that project optional text fields in `data/projects.json`: `"problem"` (what it solves), `"design"` (how it works) and `"limits"` (honest caveats). Empty fields are simply left out, so nothing is invented.
