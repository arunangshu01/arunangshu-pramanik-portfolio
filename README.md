# Arunangshu Pramanik - Portfolio

Personal portfolio with a J.A.R.V.I.S.-themed React frontend and a FastAPI backend serving portfolio data, resume PDFs, contact emails, and analytics.

- GCP target site (available after provisioning and deployment): https://arunangshupramanik.com/
- GCP API docs (same Hosting origin): https://arunangshupramanik.com/arunangshu_pramanik/portfolio/v1/docs
- Detailed API reference: [backend/API_DOCUMENTATION.md](backend/API_DOCUMENTATION.md)

## Repository layout

| Path | Purpose |
| --- | --- |
| `frontend/` | React 18, Vite, Vitest, Tailwind CSS, Framer Motion, react-icons |
| `backend/` | Python 3.12, FastAPI, Pydantic, Uvicorn |
| `backend/information/` | Portfolio JSON data |
| `backend/assets/` | Resume PDF |
| `backend/information/notes/` | Markdown notes for the Notes section |
| `cli/` | `npx arunangshu` terminal resume (zero-dependency Node package) |
| `scripts/portfolio_now.py` | Update the now-status badge from the terminal |
| `.github/workflows/ci.yml` | Backend tests, frontend tests/build, and CLI tests |
| `.github/CODEOWNERS` | Review routing to @arunangshu01 |

The frontend includes an animated boot sequence, skills grid, experience timeline, awards, responsive light/dark themes, resume links, contact form, optional ambient audio, and SEO metadata. API GET requests retry transient failures to accommodate hosting cold starts.

## Local setup

Prerequisites: Python 3.12 and Node.js 22.12+ with npm. Run commands from the repository root unless a `cd` is shown.

### Backend

```sh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8080
```

On Windows, activate with `.venv\Scripts\activate` instead. Local Swagger UI is at `http://localhost:8080/arunangshu_pramanik/portfolio/v1/docs`.

Edit `backend/.env` to configure email and analytics. Portfolio GET endpoints work without mail credentials. Never commit populated environment files.

### Frontend

In a separate terminal:

```sh
cd frontend
npm ci
cp .env.example .env.development.local
npm start
```

Open `http://localhost:3000`. Vite keeps port 3000 (and fails rather than silently switching ports). The development proxy forwards `/arunangshu_pramanik/*` to `API_PROXY_TARGET`, including resume PDF navigation. Restart the dev server after changing environment variables.

The frontend has migrated from Create React App to Vite. Rename any local `REACT_APP_API_BASE` and `REACT_APP_ENABLE_ANALYTICS` settings to `VITE_API_BASE` and `VITE_ENABLE_ANALYTICS`; old names are no longer read. `API_PROXY_TARGET` remains server-only and unchanged. The HTML entry is `frontend/index.html`; public assets retain their root-relative URLs. `npm run build` runs ESLint with zero warnings allowed, then writes production output to `frontend/build` with hashed bundles under `static/`, preserving Firebase Hosting paths and cache rules. To inspect that build locally, run `npm run preview` and open `http://localhost:4173` (the same local API proxy is available). `npm test` runs Vitest once; `npm run test:watch` starts watch mode; `npm run lint` runs linting separately. Tests disable Node's experimental Web Storage global when available so jsdom supplies browser storage on newer Node releases.

## Configuration

### Backend environment

| Variable | Purpose / default |
| --- | --- |
| `HOST`, `PORT` | Application bind settings, `0.0.0.0:8080`; the documented Uvicorn CLI command sets these explicitly |
| `DEBUG_MODE` | FastAPI debug mode; set `false` in production |
| `CORS_ORIGINS` | Comma-separated frontend origins; defaults to `http://localhost:3000` |
| `BREVO_API_KEY` | Server-side Brevo API key for contact email |
| `MAIL_FROM` | Sender address verified in Brevo |
| `RECEIVER_EMAIL` | Contact-form destination inbox |
| `CLIENT_IP_PROXY_HOPS` | Which `X-Forwarded-For` entry identifies the client: unset ignores the header (local), `0` = rightmost (direct Cloud Run), `1` = production behind the Firebase Hosting rewrite |
| `EMAIL_RATE_LIMIT_MAX_REQUESTS` | Contact requests per IP per window, `3` |
| `EMAIL_RATE_LIMIT_WINDOW_SECONDS` | Contact rate-limit window, `3600` |
| `EMAIL_RATE_LIMIT_GLOBAL_MAX_REQUESTS` | Contact requests across all clients per window, `20` |
| `VIEW_COUNTER_BACKEND` | Public counters: `memory` locally (default), `firestore` on Cloud Run |
| `GOOGLE_CLOUD_PROJECT` | Firestore project ID; production uses `ap-portfolio-241026` |
| `ANALYTICS_ADMIN_TOKEN` | Secret required in `X-Admin-Token` for analytics summary; unset returns `503` |
| `ANALYTICS_RATE_LIMIT_MAX_REQUESTS` | Analytics requests per IP per window, `30` |
| `ANALYTICS_RATE_LIMIT_WINDOW_SECONDS` | Analytics rate-limit window, `60` |
| `ANALYTICS_RATE_LIMIT_GLOBAL_MAX_REQUESTS` | Analytics requests across all clients per window, `600` |
| `ANALYTICS_SINK` | `none` (default) or `bigquery`: buffers `/analytics/track` events and flushes them to BigQuery via free batch load jobs |
| `BQ_ANALYTICS_DATASET`, `BQ_ANALYTICS_TABLE` | BigQuery destination, `portfolio_analytics.events`; created automatically on first flush |
| `BQ_FLUSH_SECONDS`, `BQ_FLUSH_BATCH` | Flush triggers: every `300`s or at `50` buffered events, whichever comes first |
| `BQ_MAX_BYTES_BILLED` | Per-query scan cap on `/analytics/warehouse`, `104857600` (100 MB) - keeps reads inside the free tier |
| `GUESTBOOK_BACKEND` | `memory` locally (default), `firestore` on Cloud Run; entries live in the `guestbook` collection |
| `GUESTBOOK_RATE_LIMIT_*` | Guestbook posts: `3`/hour/IP and `20`/hour globally |
| `GUESTBOOK_MAX_ENTRIES` | Entries returned by `GET /guestbook` and retained by the memory store, `20` |
| `GUESTBOOK_CACHE_SECONDS` | In-process cache for the guestbook list (invalidated on writes), `120` - bounds Firestore reads |
| `NOW_STATUS_BACKEND` | Where `PUT /status` overrides live: `memory` locally (default), `firestore` on Cloud Run (`portfolio_config/now_status`) |
| `GITHUB_TOKEN` | Optional read-only token; raises GitHub's API limit from 60 to 5000 requests/hour |
| `SITE_URL` | Public site origin used for share links and OG images |
| `GITHUB_USERNAME`, `LEETCODE_USERNAME` | Public profiles behind the coding-activity cards |
| `SOCIAL_CACHE_SECONDS` | Server cache for GitHub/LeetCode responses, `600` |
| `GROQ_API_KEY`, `GROQ_MODEL` | Optional: primary ask-assistant provider (`openai/gpt-oss-120b`) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional: ask-assistant fallback (`gemini-flash-latest`) |
| `ASK_RATE_LIMIT_*` | Assistant question limits: `5`/hour/IP and `60`/hour globally |

### Frontend environment

| Variable | Purpose |
| --- | --- |
| `API_PROXY_TARGET` | Development-only backend origin, e.g. `http://localhost:8080` |
| `VITE_API_BASE` | `/arunangshu_pramanik/portfolio/v1` for local proxy and Firebase Hosting; a full URL is only needed for a separately hosted API |
| `VITE_ENABLE_ANALYTICS` | Optional `true`/`false` override; analytics defaults on for production builds, off for development |

`VITE_*` variables are public build-time values, not secrets. Never put backend credentials or the analytics admin token in the frontend. Rebuild after changing production frontend variables.

## API overview

All paths below are prefixed with `/arunangshu_pramanik/portfolio/v1`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness check |
| GET | `/personal_info` | Personal details and social profiles |
| GET | `/profile_summary` | Professional summary |
| GET | `/education_details` | Education |
| GET | `/skills` | Categorized skills |
| GET | `/experience` | Roles and responsibilities |
| GET | `/projects` | Validated project cards, technologies, highlights, and preview settings |
| GET | `/projects/{project_id}/health` | Allowlisted public app health check; `up` with approximate server-measured latency, otherwise `unknown` |
| GET | `/awards_recognitions` | Awards |
| GET | `/resume/view` | Inline resume PDF |
| GET | `/resume/download` | Resume PDF attachment |
| GET | `/resume/print` | Print-friendly HTML resume rendered from the site's data files |
| GET | `/github_activity` | Cached public GitHub profile stats and recent-event counts |
| GET | `/github_feed` | Cached recent public GitHub events rendered as a changelog (deduplicated per action+repo) |
| GET | `/github_wrapped` | Aggregate stats over ~90 days of GitHub events: active days, streak, top repos |
| GET | `/repo_health` | Stars, open issues, language, and last push for each showcased repo |
| GET | `/leetcode_stats` | Cached LeetCode solved counts and ranking |
| GET | `/status` | "Now playing" badge: the stored override, else `information/now_status.json`; cached 60s |
| PUT | `/status` | Set the badge override (persists in Firestore in production); requires `X-Admin-Token` |
| DELETE | `/status` | Clear the override and revert to `now_status.json`; requires `X-Admin-Token` |
| GET | `/notes` | Note cards: title, date, excerpt from `information/notes/*.md` |
| GET | `/notes/{note_id}` | Full markdown body for one note |
| GET | `/guestbook` | Recent guestbook entries with IDs (public, cached 30s) |
| POST | `/guestbook` | Sign the guestbook (name ≤60, message ≤280 chars, no links); rate-limited, returns the new entry |
| DELETE | `/guestbook/{entry_id}` | Moderation: remove an entry; requires `X-Admin-Token` |
| GET | `/share/{project_id}` | Per-project Open Graph page; humans are redirected to `/#projects` |
| GET | `/ask/status` | Whether the ask-my-resume assistant is enabled |
| POST | `/ask` | Ask a question grounded in the portfolio data; rate-limited, `503` when no LLM key is configured |
| POST | `/send_email` | Multipart contact form (name ≤100, message ≤5000 chars); rate-limited, waits for Brevo to accept |
| POST | `/analytics/track` | JSON analytics event from a fixed allowlist; rate-limited |
| GET | `/analytics/dashboard` | Public Stats section: aggregate views, daily views, event and project counts; cached 30s, rate-limited |
| GET | `/analytics/summary` | Private in-memory event counts; requires `X-Admin-Token` |
| GET | `/analytics/warehouse` | Aggregated BigQuery event counts (`?days=`); requires `X-Admin-Token`, `503` when the sink is off |
| GET | `/analytics/trends` | Public-safe BigQuery aggregates (`?days=7\|14\|30`); cached 5 min per window, `503` when the sink is off |
| GET | `/analytics/views` | Public aggregate total views and estimated active sessions; does not increment |
| POST | `/analytics/views` | Register a page load or refresh presence with anonymous UUIDs; rate-limited |

Frontend events include page/section views, CTA/social clicks, theme toggles, command palette use, project clicks/previews/case studies, and music playback. `/analytics/track` rejects any other event name, and project counters only accept IDs published in `projects.json`, so visitors cannot add arbitrary entries to the public Stats section. Resume and contact events are recorded server-side only. Data-loading errors return a generic `DataUnavailable` message; details stay in server logs.

### Projects and previews

Edit `backend/information/projects.json` to add projects; its array order is the display order. Required fields are `id` (unique slug), `name`, `description`, and a non-empty `technologies` array. Optional fields: `duration` (e.g. `October 2026 - Present`), `live_url`, `github_url`, `highlights`, `case_study`, `status` (`live`, `in_progress`, `archived`), `featured`, `current`, `image`, and `preview_enabled`. Exactly one project should set `current: true`; it drives the "now //" strip in the hero, which hides itself when no project is flagged. Use `null` for unavailable URLs/images. Keep screenshots in `frontend/public/` and reference them with a root-relative path such as `/mahakal-preview.png`.

The Projects section uses a clickable screenshot card, not a live screenshot service or server-side URL scraper. Mahakal's thumbnail was captured from its public, signed-out page; it does not automatically refresh. The optional live demo is an explicitly loaded iframe for trusted external HTTPS sites only. It is sandboxed, sends no referrer, and cannot access the microphone, camera, or geolocation. Sign-in, browser cookie restrictions, and frame-blocking headers may limit embedded features; the full-app link remains available. Set `preview_enabled: false` for projects that should not be embedded. Only enable embeds for sites you trust. A failed/missing screenshot falls back to a branded card.

To refresh the Mahakal screenshot using installed Google Chrome (the pinned Playwright CLI runs from npm's tool cache, not as an app dependency):

```bash
npm exec --yes --package=playwright@1.55.1 -- playwright screenshot \
  --channel chrome --viewport-size '1440,900' --wait-for-timeout 12000 \
  --timeout 60000 --block-service-workers https://mahakal.arunangshupramanik.com/ \
  frontend/public/mahakal-preview.png
```

Project cards wake their backend on first visibility, hover, or keyboard focus. The browser shares one background health request per project per page load (including remounts), never retries it, and ignores failures. Projects without an explicitly allowlisted backend have no health UI or requests. The portfolio backend proxies only the four fixed public health URLs in `backend/routers/projects.py`, does not follow redirects, times out after 15 seconds, collapses concurrent checks, and caches both successes and failures for 60 seconds per process. This avoids the apps' cross-origin response restrictions without changing their cloud configuration. A successful HTTP 200 with an `ok`/`healthy` status shows **Up** and approximate server-to-app latency; every other result shows **Unknown** with no latency. This is a one-shot observation, not continuous uptime monitoring, and timing may include a cold start. Requests can incur normal hosting costs.

Project changes require a PR/deployment to update production. No extra cloud resource, secret, or paid preview service is needed. Project clicks and demo loads use the existing private event tracker.

### Public view counter

The footer displays **total views** and **viewing now (approx.)**. It refreshes about every 30 seconds while the page is visible, stops requests in hidden tabs, and recovers from failures without showing a false zero. Requests are cancelled on unmount, time out after 10 seconds, and back off for 60 seconds after rate limiting.

- A view is a page load, not a unique person. One page-load UUID is reused across request retries, React remounts, and heartbeats. A refresh creates a new view. A session UUID is stored in `sessionStorage`; storage-blocked browsers use an in-memory fallback. Tabs may share a copied session ID, so active sessions are only an estimate.
- Active sessions have sent a heartbeat in the last 90 seconds. Counts can lag due to polling, cold starts, and a 10-second backend aggregation cache. These are near-real-time estimates, not exact concurrent visitors or bot-proof statistics.
- The new public endpoint only accepts UUIDs and returns `total_views` and `viewing_now`. Firestore records contain anonymous IDs and timestamps, not IP addresses, referrers, or private event metadata. Existing private analytics remains separate and admin-only.
- Production uses Firestore transactions to atomically deduplicate page-load IDs and increment the permanent `portfolio_stats/views` aggregate. `portfolio_views` and `portfolio_sessions` have `expires_at` TTL policies for cleanup after 24 hours of inactivity; the aggregate has no TTL. Cleanup is asynchronous, and activity filtering does not depend on deletion timing. A page returning after more than 24 hours of inactivity can be counted again once its deduplication record expires.
- Totals start fresh when this feature is deployed; previous in-memory event history cannot be recovered. Development uses an isolated, bounded memory store. `VITE_ENABLE_ANALYTICS=false` fetches public stats without registering views or heartbeats; use `true` in `.env.development.local` to exercise local tracking.
- Heartbeats are limited to 10 requests/minute per IP using the existing process-local limiter design. This is best-effort protection, not a distributed abuse control; shared networks and multiple tabs can hit the limit.
- Each heartbeat writes the session and view expiry records; a new page load also updates the total. Firestore reads/writes, TTL deletion, and Cloud Run requests can incur charges. Review billing if traffic grows; no zero-cost guarantee is made.

### Ask-my-resume assistant, share links, and activity cards

- The floating assistant widget (bottom-left) answers questions grounded only in `backend/information/*.json`, including every project's complete highlights and case study (problem, approach, decisions, challenges, and outcome). Missing details must be acknowledged rather than inferred; project data is loaded first within the bounded context budget. It is disabled until `GROQ_API_KEY` or `GEMINI_API_KEY` is configured; `GET /ask/status` reports availability and the widget hides itself when off. Questions are limited to 5/hour/IP and 60/hour globally, answers are capped at ~320 tokens, and identical questions are cached for an hour. To enable it in production, create a `portfolio-groq-api-key` secret, grant `portfolio-run` access, and add `GROQ_API_KEY=portfolio-groq-api-key:latest` to the deploy workflow's `--set-secrets` list.
- `GET /share/{project_id}` returns a page carrying that project's Open Graph/Twitter tags (its own screenshot as `og:image`) and redirects human visitors to `/#projects`. The case-study overlay's link button copies it; sharing that URL on social platforms shows the project card.
- `GET /resume/print` renders a print-friendly HTML resume from the same JSON data as the site, so it stays in sync with content edits. Reachable via the command palette's "Print resume" action.
- The coding-activity cards under About call cached `GET /github_activity` (public profile + recent event counts) and `GET /leetcode_stats` (solved counts + ranking via LeetCode's public GraphQL). Each is cached server-side for `SOCIAL_CACHE_SECONDS` and hides entirely on failure - no false zeros.
- Below those cards, a "Recently updated" card lists `GET /github_feed` events (pushes, PRs, reviews, releases, deduplicated per action+repo), and the footer shows a pulsing "now" badge from `GET /status`. Update the badge without a deploy via `PUT /status` and the admin token, or edit `backend/information/now_status.json` (`kind`: `building`/`reading`/`learning`/`exploring`/`listening`, plus `label` and optional `url`). Both components self-hide on failure or empty data.
- With `ANALYTICS_SINK=bigquery`, tracked events are buffered and flushed to `portfolio_analytics.events` via batch load jobs, which are free (streaming inserts are billed and deliberately unused). The runtime service account needs `roles/bigquery.dataEditor` + `roles/bigquery.jobUser`. `GET /analytics/warehouse?days=N` returns admin aggregates; every query sets `maximum_bytes_billed` so reads cannot exceed the free tier. Failed flushes re-buffer rows, and a final flush runs at shutdown. The Stats section also renders `GET /analytics/trends` - the same data stripped of client IPs and metadata - and hides it when the sink is off.
- Below the activity cards, `/github_wrapped` chips show 90-day event totals, active days, and streak; `/repo_health` chips show each showcased repo's stars, language, and last push. A **Guestbook** section lets visitors leave short notes (`POST /guestbook`, 3/hour/IP); entries are stored in Firestore (`GUESTBOOK_BACKEND=firestore`) or a bounded memory deque locally. Links are rejected, control/bidi characters are stripped, and a hidden honeypot field silently drops bot submissions; remove anything unwanted with `DELETE /guestbook/{id}`. A **Notes** section renders markdown files from `backend/information/notes/` (`YYYY-MM-DD-slug.md`, title from the first `# ` heading) as cards with a reader modal; IDs must match exactly.
- GitHub-backed endpoints share one cached events fetch, collapse concurrent cold requests into a single upstream call, back off for 60s after a failure, and keep serving the last good data during an outage. Set the `GITHUB_TOKEN` secret if the shared Cloud Run egress IP hits GitHub's 60/hour anonymous limit.
- **Now-status badge.** `PUT /status` stores an override in Firestore (`NOW_STATUS_BACKEND=firestore`), because the Cloud Run filesystem is ephemeral and file writes would be lost on the next cold start. The override wins over `now_status.json` until `DELETE /status` clears it. From the terminal:

  ```bash
  export ANALYTICS_ADMIN_TOKEN=...
  python3 scripts/portfolio_now.py "fixing airflow retries" --kind building
  python3 scripts/portfolio_now.py --show
  python3 scripts/portfolio_now.py --reset   # back to now_status.json
  ```
- **API Playground** (`#api`, also in the command palette and footer). Visitors can pick any public read-only endpoint, send a real request, and see the status, latency, size, and syntax-highlighted JSON, or copy it as `curl`. Write and admin endpoints are excluded, requests are throttled client-side, and responses render as text (never HTML). Usage is tracked as the `api_try` event.
- **Terminal resume** (`cli/`). `npx arunangshu` prints a boxed resume card fetched live from the API, falling back per section to a bundled snapshot. It has zero dependencies and strips control characters from fetched data. The playground shows an `npx arunangshu` card only once the package exists on npm. See [cli/README.md](cli/README.md) for publishing.

## Verification and contribution workflow

Backend (with its virtual environment activated):

```sh
cd backend
python -m pytest tests -v
```

Frontend:

```sh
cd frontend
npm ci
npm test
CI=true npm run build
```

Terminal resume CLI (Node 18+, no install step):

```sh
cd cli
npm test
```

Backend tests mock email delivery; CI requires no production secrets. Backend CI also builds the Linux/amd64 API container before merging. Frontend production builds treat warnings as errors in CI.

Work on a feature branch, run the checks, and open a pull request into the default branch. Include a summary, test results, UI screenshots when applicable, and any deployment/environment changes. Never include real credentials or private contact-form payloads.

CI runs all three jobs for every pull request, pushes to `main`/`master`, and manual dispatch. There are no path filters, so required checks are not left pending for documentation-only changes. CODEOWNERS requests review; GitHub rulesets enforce approval and checks, not this file alone.

## Deployment: Google Cloud (same pattern as Mahakal)

```text
Firebase Hosting: arunangshu-pramanik-portfolio
  /                         React static build + CDN + TLS
  /arunangshu_pramanik/**    Cloud Run: portfolio-api (asia-south1)
                              Secret Manager: email credentials and analytics token
GitHub main push -> CI passes -> Deploy -> health checks
```

This portfolio uses GCP project `ap-portfolio-241026` (project number `782289955945`), separate from Mahakal. The owner has created Firebase Hosting site `arunangshu-pramanik-portfolio`. Public view counters use the Firestore Native `(default)` database in `asia-south1`; no OAuth client or Firebase browser SDK/API key is needed.

Setup status on 24 October 2026: required APIs, the `portfolio` Artifact Registry repository in `asia-south1`, runtime/deployer service accounts, four populated secrets with enabled versions and runtime access, and repository-restricted WIF authentication have been provisioned. GitHub deployment variables and a `main`-only `production` environment are configured. The active `protect-main` ruleset requires PRs, resolved conversations, and both up-to-date CI checks; force pushes/deletion are blocked, with no bypass actors or mandatory reviewer approvals. Secret-version readiness has been verified without accessing payloads. The initial GCP deployment has succeeded. Subsequent changes, including public view counters, use the same PR and CI workflow.

| File | Purpose |
| --- | --- |
| `firebase.json` | Vite output `frontend/build`, API rewrite before SPA fallback, cache/security headers |
| `backend/Dockerfile`, `backend/.dockerignore` | Non-root Python container; excludes local environment files and virtualenv |
| `deploy/cloud-run.env.yaml` | Non-secret production settings |
| `.github/workflows/deploy.yml` | Keyless GCP authentication, verification, image push, backend and frontend deployment |

Automatic deploys require successful CI on a push to `main`. Manual deploys are also restricted to `main` and rerun backend/frontend checks before authentication. Stale main commits are rejected. The `production` environment can add an approval gate. No production secrets or service-account JSON keys belong in GitHub.

Cloud Run uses one Uvicorn worker, scales to zero, and is capped at one instance to limit costs. Public view totals are durable in Firestore. **The private event tracker and rate limits remain process-local and reset on restarts; rolling revisions can overlap.** Do not rely on these limits for strong abuse protection. Durable private event analytics/distributed rate limiting would require a separate storage design. The Cloud Run service is publicly invokable for Firebase Hosting compatibility; CORS does not make the direct API private.

Uvicorn runs with `--no-proxy-headers`; the app picks the client IP itself from `X-Forwarded-For` using `CLIENT_IP_PROXY_HOPS`. Proxies append to that header, so only the rightmost entries are written by Google's infrastructure and the leftmost ones can be forged. Production uses `1` for the Hosting rewrite (`<forged...>, <client>, <Hosting egress>`). Callers that bypass Hosting and hit the `run.app` URL directly can still choose their per-IP key, so every limiter also has a global cap across all clients, and idle keys are pruned to keep memory bounded. After a deploy, confirm the header shape once: `/analytics/summary` shows the `client` recorded per event, which should be your own public IP.

### Firestore setup reference

Completed for `ap-portfolio-241026`: Firestore API enabled, Native `(default)` database created in `asia-south1`, `roles/datastore.user` granted to `portfolio-run`, and active TTL policies on `expires_at` for `portfolio_views` and `portfolio_sessions`. The public aggregate document has no TTL. No new secret or browser credential is required.

For a fresh project only, provision these resources before enabling `VIEW_COUNTER_BACKEND=firestore`:

```bash
gcloud services enable firestore.googleapis.com --project="$PROJECT_ID"
gcloud firestore databases create --database='(default)' --location=asia-south1 \
  --type=firestore-native --project="$PROJECT_ID"
gcloud projects add-iam-policy-binding "$PROJECT_ID" --member="serviceAccount:$RUN_SA" \
  --role=roles/datastore.user
for collection in portfolio_views portfolio_sessions; do
  gcloud firestore fields ttls update expires_at --collection-group="$collection" \
    --enable-ttl --database='(default)' --project="$PROJECT_ID"
done
```

TTL permanently deletes expired anonymous records; enable it only after approving the retention policy. These commands are a reference, not an idempotent script. Cloud Run uses its runtime identity automatically. Local development defaults to memory and needs no GCP credentials; testing against Firestore locally requires explicitly selecting that backend/project and configuring Application Default Credentials. Do not point development traffic at production counters unintentionally.

### Manual GCP setup - do these in order

The setup commands below are retained as a provisioning reference. Check the status above before running them: do not recreate existing resources. Secret entry in step 4 is complete; publishing and deployment follow step 8. Use an administrator account for any remaining provisioning. Stop if a command fails; these creation commands are not an idempotent setup script.

#### 1. Create the project, link billing, and add Firebase

1. In Google Cloud Console, create a **new portfolio project** with an available project ID. Do not select `mahakal-ai-230925`.
2. Link billing. In Billing → Budgets & alerts, create a project-scoped budget with email alerts. A budget is an alert, **not a spending cap**; free-tier eligibility and actual usage determine charges.
3. In Firebase Console, choose **Add Firebase to an existing Google Cloud project**, select the new project, and finish setup. Google Analytics is optional and not needed for the app's own analytics.
4. In Firebase Hosting, create the site ID **`arunangshu-pramanik-portfolio`**. If unavailable, choose another ID and update `firebase.json`, `deploy/cloud-run.env.yaml`, `frontend/index.html`, `frontend/public/robots.txt`, `frontend/public/sitemap.xml`, and the target URLs in this README before merging. No Firebase SDK/web app registration is needed for this static site.

#### 2. Authenticate your terminal and set identifiers

Install Google Cloud CLI and GitHub CLI if missing; use Node.js 22 for Firebase CLI. Run from the repository root:

```bash
gcloud auth login
gh auth login
export PROJECT_ID='ap-portfolio-241026'
export REGION='asia-south1'
export GITHUB_REPO='arunangshu01/arunangshu-pramanik-portfolio'
export RUN_SA="portfolio-run@${PROJECT_ID}.iam.gserviceaccount.com"
export DEPLOY_SA="portfolio-deployer@${PROJECT_ID}.iam.gserviceaccount.com"
gcloud config set project "$PROJECT_ID"
export PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
export REPO_ID=$(gh api "repos/$GITHUB_REPO" --jq '.id')
export OWNER_ID=$(gh api "repos/$GITHUB_REPO" --jq '.owner.id')
```

Use the same terminal for subsequent commands so the variables remain set. The workflow assumes `main` is the production branch; if yours differs, update deployment guards, branch filters, WIF conditions, and GitHub environment restrictions consistently.

#### 3. Enable services and create the Docker registry

```bash
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  secretmanager.googleapis.com firebase.googleapis.com \
  firebasehosting.googleapis.com cloudresourcemanager.googleapis.com \
  serviceusage.googleapis.com

gcloud artifacts repositories create portfolio \
  --repository-format=docker --location="$REGION" \
  --description='Portfolio API images'
```

In Artifact Registry, review storage usage and configure a cleanup policy after deciding your rollback retention. No automatic image deletion policy is applied by this repo.

#### 4. Create runtime identity and secrets

```bash
gcloud iam service-accounts create portfolio-run \
  --display-name='Portfolio Cloud Run runtime'

for secret in portfolio-brevo-api-key portfolio-mail-from portfolio-receiver-email portfolio-analytics-admin-token; do
  gcloud secrets create "$secret" --replication-policy=automatic
  gcloud secrets add-iam-policy-binding "$secret" \
    --member="serviceAccount:$RUN_SA" --role=roles/secretmanager.secretAccessor
done
```

In **Secret Manager → each secret → New version**, enter the value directly in the console:

| Secret ID | Value |
| --- | --- |
| `portfolio-brevo-api-key` | Your Brevo API key |
| `portfolio-mail-from` | Sender address verified in Brevo |
| `portfolio-receiver-email` | Inbox for contact messages |
| `portfolio-analytics-admin-token` | Strong random token generated by your password manager |

Keep values out of terminal history, chat, Git, and frontend settings. Every secret needs an enabled version before deployment. Cloud Run injects these as environment variables; the application needs no Secret Manager SDK or additional Python dependency. The runtime identity has access only to these four secrets, not project-wide Secret Manager access. Secret changes take effect on a **new revision**: rerun Deploy after rotation. Rotate any credential previously exposed in Git history; `.gitignore` does not remove it from history.

#### 5. Create the GitHub deployer identity

```bash
gcloud iam service-accounts create portfolio-deployer \
  --display-name='Portfolio GitHub deployer'

for role in roles/run.admin roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:$DEPLOY_SA" --role="$role"
done

gcloud artifacts repositories add-iam-policy-binding portfolio --location="$REGION" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/artifactregistry.writer

gcloud iam service-accounts add-iam-policy-binding "$RUN_SA" \
  --member="serviceAccount:$DEPLOY_SA" --role=roles/iam.serviceAccountUser
```

The deployer can update Cloud Run and Hosting in this dedicated project but cannot read secret values directly. It can deploy code running as the runtime identity, so protect its GitHub workflow and repository access accordingly. Organization policies must permit a publicly invokable Cloud Run service; ask your administrator if public IAM is prohibited rather than weakening an organization policy.

#### 6. Configure keyless GitHub authentication (WIF)

```bash
gcloud iam workload-identity-pools create github --location=global \
  --display-name='Portfolio GitHub Actions'

gcloud iam workload-identity-pools providers create-oidc portfolio-repo \
  --location=global --workload-identity-pool=github \
  --display-name='Portfolio production workflow' \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id' \
  --attribute-condition="assertion.repository_id=='${REPO_ID}' && assertion.repository_owner_id=='${OWNER_ID}' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='${GITHUB_REPO}/.github/workflows/deploy.yml@refs/heads/main'"

gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github/attribute.repository_id/${REPO_ID}"

printf 'GCP_PROJECT_ID=%s\nGCP_DEPLOY_SA=%s\nGCP_WIF_PROVIDER=projects/%s/locations/global/workloadIdentityPools/github/providers/portfolio-repo\n' \
  "$PROJECT_ID" "$DEPLOY_SA" "$PROJECT_NUMBER"
```

The condition uses immutable repository/owner IDs and restricts authentication to the production workflow on `main`. Do not create or upload a service-account JSON key. Allow a few minutes for new IAM/WIF bindings to propagate if the first authentication attempt fails.

#### 7. Configure GitHub variables, environment, and gatekeeping

In **Settings → Secrets and variables → Actions → Variables**, add the three identifiers printed above:

| Variable | Value |
| --- | --- |
| `GCP_PROJECT_ID` | Your new project ID |
| `GCP_DEPLOY_SA` | `portfolio-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com` |
| `GCP_WIF_PROVIDER` | Full provider resource name printed in step 6 |

Then:

1. Create **Settings → Environments → `production`**. Limit deployment branches to `main`. Add a required reviewer if your plan supports it and you want approval before every deployment; ensure your self-review setting does not block a solo-maintainer deployment.
2. Enable Actions and permit the Google authentication/setup actions. Keep default token permissions read-only; only Deploy requests OIDC permission. Require approval for workflows from outside contributors as appropriate.
3. Add an active default-branch ruleset requiring PRs, conversation resolution, up-to-date branches, and the checks **`Backend tests`** and **`Frontend tests and build`** after their first run. Block force pushes and branch deletion.
4. For a solo maintainer, leave merge approval requirements off: you cannot approve your own PR. With another trusted maintainer, require an approval and CODEOWNERS review. Confirm `@arunangshu01` has write access. Limit write/admin access and explicitly review bypass permissions.
5. Enable dependency alerts/security updates, secret scanning, and push protection where supported. GitHub plan/repository visibility affect whether rulesets and environment protections are enforced; verify availability rather than assuming a saved setting is active.

#### 8. Validate locally, merge, and perform the first deploy

1. Start Docker Desktop. From the repo root, build with `docker build --platform linux/amd64 -t portfolio-api:local backend`. Run `docker run --rm -p 8080:8080 -e DEBUG_MODE=false portfolio-api:local`, then check `http://localhost:8080/arunangshu_pramanik/portfolio/v1/health` in another terminal. This checks container startup without production mail secrets.
2. Run the backend/frontend verification commands above. Create local env files from the examples only if you need local mail functionality.
3. Commit and push this feature branch; open a PR into `main`. Confirm both CI checks pass before merging.
4. Merge the PR. When CI passes on the `main` push, **Actions → Deploy** builds and deploys Cloud Run first, checks its health, deploys Firebase Hosting, then checks the site and same-origin API rewrite. Approve the environment gate if configured.
5. To retry after fixing setup, use **Actions → Deploy → Run workflow → main**. Manual runs repeat tests/build; they do not bypass verification. A rejected stale commit means a newer main deployment should run instead.
6. Open the Hosting URL shown in Firebase Console. Check portfolio sections, resume view/download, the API docs, theme switching, and actual contact email delivery. The automated smoke test does not send email.
7. Verify `/analytics/summary` returns an authorization failure without a token and succeeds with the configured `X-Admin-Token`. Do not put the token in a browser URL.

#### 9. Monitoring, cutover, and rollback

- In Cloud Monitoring, add an HTTPS uptime check for your Hosting domain at `/arunangshu_pramanik/portfolio/v1/health` and an email notification channel; configure availability and Cloud Run 5xx alerts. Review monitoring costs before enabling checks.
- Use Cloud Run → Logs for startup and delivery failures. Never add credential values or contact message bodies to logs.
- Update external profile links/Search Console to the new site after successful smoke tests. The legacy Render deployment has been decommissioned; only the Firebase Hosting + Cloud Run stack is live.
- SEO canonical/Open Graph/sitemap URLs target the proposed Firebase site. If you later add a custom domain, verify its DNS/TLS in Firebase and update SEO URLs plus allowed origins in the same PR.
- Backend and frontend updates are sequential, not atomic. Keep API changes backward-compatible. If Hosting deployment fails after API deployment, the previous frontend remains live against the new API.
- For a normal rollback, revert the faulty change via a new PR, pass CI, and merge. For an emergency, a GCP administrator can route Cloud Run traffic to a known-good revision and restore a previous Firebase Hosting release in the consoles; coordinate both sides. A later Deploy will replace that manual rollback.
- Review billing, registry storage, and Secret Manager usage regularly. Scale-to-zero and instance limits reduce usage but **do not guarantee a zero bill**.

## Asset maintenance

From `frontend/`:

- `python3 scripts/gen_og_image.py` regenerates `public/og-image.png`.
- `python3 scripts/gen_ambient.py` generates the ambient loop WAV.
- On macOS, `afconvert -f m4af -d aac -b 96000 /tmp/ambient.wav public/ambient.m4a` encodes the ambient audio.

These optional asset scripts are separate from the application build and may require additional local tooling.

## License

[Apache License 2.0](LICENSE), preserved from the original frontend and backend repositories. Third-party trademarks and assets remain subject to their respective rights.
