# 🔍 Bey-SAST

**Bey-SAST** is a self-hosted, containerized Static Application Security Testing
(SAST) platform that scans source code for security vulnerabilities, code quality
issues, and complexity problems. It supports **C#, JavaScript, and Razor (.cshtml)**
and produces universal **SARIF 2.1.0** reports.

Results are visualized in the **Bey Sast Dashboard** — a built-in web UI with
OWASP Top 10, OWASP ASVS, trend charts, and AI-powered fix recommendations.

---

## Features

- **Multi-engine scanning** — Horusec, ESLint, lizard, and Roslyn Analyzers
- **Three scan modes** — branch, tag, and PR (diff-only)
- **Multi-repo support** — manage multiple repositories from different providers
  (GitHub, GitLab, Bitbucket, Azure DevOps) in a single container
- **SARIF 2.1.0 output** — compatible with GitHub Advanced Security, Azure DevOps,
  and VS Code natively
- **OWASP Top 10 (2021) and OWASP ASVS (v4.0)** classification on every finding
- **REST API** — full feature parity with CLI, suitable for CI/CD integration
- **Bey Sast Dashboard** — interactive web UI with charts, code viewer, and
  AI-powered fix recommendations (requires Claude API key)
- **Downloadable reports** — SARIF, JSON, or standalone HTML

---

## Prerequisites

The following must be installed on the **host machine**:

| Requirement | Minimum Version | Notes |
|-------------|-----------------|-------|
| Docker | 24.0+ | |
| Docker Compose | v2.20+ | Included with Docker Desktop |
| Git | 2.30+ | Only needed to clone this repo |

> No other runtimes (.NET, Python, Node.js) are needed on the host.
> Everything runs inside the container.

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/your-org/bey-sast.git
cd bey-sast
```

### 2. Configure environment (optional)

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Required for AI fix recommendations in the dashboard (optional)
CLAUDE_API_KEY=sk-ant-xxxxxxxxxxxxxxxx

# Optional: protect the API with a key
# If set, all API calls must include header: X-API-Key: <value>
SAST_API_KEY=
```

### 3. Start the container

```bash
docker compose up -d
```

This will:
- Build the image (first run takes 3–5 minutes)
- Start the Bey Sast Dashboard at **http://localhost:3030**
- Start the REST API at **http://localhost:3031**

### 4. Verify

```bash
# Check container is running
docker compose ps

# Check engine status
curl http://localhost:3031/api/health
```

Expected response:
```json
{
  "status": "ok",
  "engines": {
    "horusec": { "installed": true },
    "eslint":  { "installed": true },
    "lizard":  { "installed": true },
    "roslyn":  { "installed": true }
  }
}
```

### 5. Open the dashboard

Navigate to **http://localhost:3030** in your browser.

---

## Quick Start

### Register a repository

```bash
docker exec -it bey-sast bey-sast repo add \
  --name myapp \
  --url  https://github.com/your-org/myapp.git \
  --provider github \
  --auth pat
# You will be prompted for your Personal Access Token
```

### Run your first scan

```bash
docker exec -it bey-sast bey-sast scan \
  --name myapp \
  --mode branch \
  --ref  main \
  --pull
```

### View results

Open **http://localhost:3030** → click **Reports** → select your scan.

---

## CLI Reference

All CLI commands are run inside the container using `docker exec`:

```bash
docker exec [-it] bey-sast bey-sast <command> [options]
```

Use `-it` for commands that require interactive input (e.g. `repo add`, `config set`).

---

### `repo add` — Register a repository

```bash
bey-sast repo add \
  --name     <string>    # Unique name used in all other commands
  --url      <string>    # Clone URL (HTTPS or SSH)
  --provider <string>    # github | gitlab | bitbucket | azuredevops | generic
  --auth     <string>    # pat | ssh  (default: pat)
```

You will be prompted interactively for your PAT or SSH key details.

**Examples:**
```bash
# GitHub via HTTPS + PAT
bey-sast repo add --name myapp --url https://github.com/org/myapp.git \
  --provider github --auth pat

# Azure DevOps via SSH
bey-sast repo add --name backend --url git@ssh.dev.azure.com:v3/org/proj/repo \
  --provider azuredevops --auth ssh
```

---

### `repo list` — List repositories

```bash
bey-sast repo list
```

---

### `repo remove` — Remove a repository

```bash
bey-sast repo remove --name <string>
bey-sast repo remove --name <string> --purge   # also deletes cloned source
```

---

### `repo pull` — Clone or update a repository ref

```bash
# Pull a branch
bey-sast repo pull --name myapp --ref main --type branch

# Pull a tag
bey-sast repo pull --name myapp --ref v1.2.0 --type tag

# Pull both branches for a PR
bey-sast repo pull --name myapp --ref feature/login:main --type pr
```

---

### `scan` — Run a SAST scan

```bash
# Branch scan (full codebase)
bey-sast scan \
  --name  <string>    # Registered repo name
  --mode  branch \
  --ref   <string>    # Branch name
  [--pull]            # Auto-pull before scan
  [--engines horusec,eslint,lizard,roslyn]
  [--threshold /path/to/threshold.json]

# Tag scan
bey-sast scan --name myapp --mode tag --ref v1.2.0 --pull

# PR scan (diff only — changed files between source and target branch)
bey-sast scan \
  --name   myapp \
  --mode   pr \
  --source feature/login \
  --target main \
  --pull
```

**Threshold config** (`threshold.json`):
```json
{
  "maxErrors": 0,
  "maxWarnings": 20,
  "complexity": { "maxCCN": 10, "maxFunctionLength": 200 }
}
```

**Exit codes:**

| Code | Meaning |
|------|---------|
| `0` | Scan passed — threshold not breached |
| `1` | Scan failed — threshold breached |
| `2` | Infrastructure error — all engines failed |

---

### `report list` — List available reports

```bash
bey-sast report list
bey-sast report list --name myapp
bey-sast report list --name myapp --ref main --limit 10
```

---

### `report download` — Download a report

```bash
# Download as SARIF (default)
bey-sast report download --id a1b2c3d4

# Download as JSON
bey-sast report download --id a1b2c3d4 --format json --out ./report.json

# Download as standalone HTML (self-contained, suitable for email)
bey-sast report download --id a1b2c3d4 --format html --out ./report.html
```

---

### `config set` / `config show`

```bash
# Set a config key (interactive masked prompt)
docker exec -it bey-sast bey-sast config set --key CLAUDE_API_KEY
docker exec -it bey-sast bey-sast config set --key DEFAULT_ENGINES

# Show current config (secrets masked)
docker exec bey-sast bey-sast config show
```

**Available config keys:**

| Key | Description | Default |
|-----|-------------|---------|
| `CLAUDE_API_KEY` | Anthropic API key for AI recommendations | — |
| `DEFAULT_ENGINES` | Default engines when `--engines` not specified | all |
| `MAX_CONCURRENT_ENGINES` | Max parallel engines | `4` |
| `API_KEY` | API authentication key (empty = disabled) | — |

---

### `serve` — Start the web server

```bash
bey-sast serve
bey-sast serve --port 8080
```

> Normally handled automatically on container startup. Only needed if nginx
> or the API server was stopped manually.

---

## REST API Reference

The API is available at:
- `http://localhost:3031` — direct access from host
- `http://localhost:3030/api` — via nginx (same container, port 3030)

All requests and responses use `Content-Type: application/json`.

If `SAST_API_KEY` is set, include the header on every request:
```
X-API-Key: <your-key>
```

---

### Repositories

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/repos` | List all registered repositories |
| `POST` | `/api/repos` | Register a new repository |
| `DELETE` | `/api/repos/:name` | Remove a repository |
| `POST` | `/api/repos/:name/pull` | Pull a ref |

**Register a repository:**
```bash
curl -X POST http://localhost:3031/api/repos \
  -H "Content-Type: application/json" \
  -d '{
    "name":     "myapp",
    "url":      "https://github.com/org/myapp.git",
    "provider": "github",
    "auth":     "pat",
    "pat":      "ghp_xxxxxxxxxxxx"
  }'
```

**Pull a branch:**
```bash
curl -X POST http://localhost:3031/api/repos/myapp/pull \
  -H "Content-Type: application/json" \
  -d '{ "ref": "main", "type": "branch" }'
```

**Pull for PR (source → target):**
```bash
curl -X POST http://localhost:3031/api/repos/myapp/pull \
  -H "Content-Type: application/json" \
  -d '{ "source": "feature/login", "target": "main", "type": "pr" }'
```

---

### Scans

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/scans` | List scan history |
| `POST` | `/api/scans` | Trigger a new scan (async) |
| `GET` | `/api/scans/:id` | Get scan status and result |
| `GET` | `/api/scans/:id/stream` | SSE stream of live scan progress |

**Trigger a branch scan:**
```bash
curl -X POST http://localhost:3031/api/scans \
  -H "Content-Type: application/json" \
  -d '{
    "name": "myapp",
    "mode": "branch",
    "ref":  "main",
    "pull": true
  }'
```

Response:
```json
{ "scanId": "a1b2c3d4", "status": "started", "streamUrl": "/api/scans/a1b2c3d4/stream" }
```

**Trigger a PR scan:**
```bash
curl -X POST http://localhost:3031/api/scans \
  -H "Content-Type: application/json" \
  -d '{
    "name":   "myapp",
    "mode":   "pr",
    "source": "feature/login",
    "target": "main",
    "pull":   true,
    "threshold": { "maxErrors": 0, "maxWarnings": 20 }
  }'
```

**Poll scan status:**
```bash
curl http://localhost:3031/api/scans/a1b2c3d4
```

**Stream live progress (SSE):**
```bash
curl -N http://localhost:3031/api/scans/a1b2c3d4/stream
```

Output:
```
data: {"type":"start","scanId":"a1b2c3d4","engines":["horusec","eslint","lizard","roslyn"]}
data: {"type":"engine","engine":"horusec","status":"running"}
data: {"type":"engine","engine":"horusec","status":"done","counts":{"error":3,"warning":28,"note":11}}
data: {"type":"complete","summary":{"error":6,"warning":55},"exitCode":1}
```

---

### Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/reports` | List all reports |
| `GET` | `/api/reports/:id` | Get SARIF content of a report |
| `GET` | `/api/reports/:id/download` | Download report |
| `DELETE` | `/api/reports/:id` | Delete a report |

**List reports:**
```bash
curl "http://localhost:3031/api/reports?repo=myapp&ref=main&limit=10"
```

**Download as SARIF:**
```bash
curl -o report.sarif "http://localhost:3031/api/reports/a1b2c3d4/download?format=sarif"
```

**Download as standalone HTML:**
```bash
curl -o report.html "http://localhost:3031/api/reports/a1b2c3d4/download?format=html"
```

---

### Config

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/config` | Get config (secrets masked) |
| `PUT` | `/api/config` | Update config keys |

```bash
# Get config
curl http://localhost:3031/api/config

# Update config
curl -X PUT http://localhost:3031/api/config \
  -H "Content-Type: application/json" \
  -d '{ "DEFAULT_ENGINES": "horusec,eslint", "MAX_CONCURRENT_ENGINES": 2 }'
```

---

### Health

```bash
curl http://localhost:3031/api/health
```

---

## Bey Sast Dashboard

Open **http://localhost:3030** in your browser.

### Pages

#### 🏠 Home
Aggregate overview across all repositories and scans. Shows:
- KPI cards: total repos, scans, errors, warnings
- Severity distribution donut chart
- Issues-per-repo stacked bar chart
- Error trend over time (line chart)
- Top 10 most violated rules

#### 📦 Repositories
Manage all registered repositories. From each repo card you can:
- **Pull** a branch, tag, or PR
- **Scan** a branch, tag, or PR (opens a scan config panel)
- **Remove** the repo from the registry

To add a new repository, click **+ Add Repository** and fill in the form.
Credentials (PAT or SSH passphrase) are entered securely in the browser form.

#### 🔍 Scans
Trigger new scans and monitor progress. Features:
- **Live scan progress** — per-engine status indicators and live log stream
- **Scan history table** — all past scans with status, error/warning counts,
  and download buttons

To trigger a scan, click **+ New Scan**, select your repo and mode, configure
options, and click **Start Scan**. Progress streams in real time.

#### 📊 Reports
Browse and analyze scan results. Layout:
- **Left tree** — repos → branches/tags/PRs → individual scan files
- **Right viewer** — full analytical view with 6 tabs:

| Tab | Content |
|-----|---------|
| **Overview** | KPI cards, severity donut, category bar, top files, engine radar, trend line |
| **Security** | Findings grouped by code smell type (SQL injection, XSS, etc.) |
| **Code Quality** | Findings grouped by quality smell (long method, magic numbers, etc.) |
| **Complexity** | Scatter chart of functions by CCN vs length + findings table |
| **OWASP Top 10** | Bar chart A01–A10 + filtered findings table |
| **OWASP ASVS** | Chapter compliance bar chart (V1–V14) + findings per chapter |

Clicking any finding row opens the **Finding Detail panel**:
- Shows the affected lines of code with syntax highlighting
- Displays rule info, OWASP category, CWE reference
- **Generate Fix** button (requires `CLAUDE_API_KEY`) — calls the Claude AI API
  and streams a context-aware fix recommendation and corrected code example

To download a report, click the **⬇ Download** button in the report viewer
header and select SARIF, JSON, or standalone HTML.

#### ⚙️ Settings
- Enable/disable scan engines and set complexity thresholds
- Configure Claude API key for AI recommendations
- View API base URL and example integration snippets
- Danger zone: clear scan history, reset config

---

## CI/CD Integration

### Azure DevOps — CLI approach

```yaml
# azure-pipelines-pr.yml
trigger: none
pr:
  branches:
    include: ['*']

jobs:
  - job: BeySAST
    steps:
      - script: |
          docker exec bey-sast bey-sast scan \
            --name   $(Build.Repository.Name) \
            --mode   pr \
            --source $(System.PullRequest.SourceBranch) \
            --target $(System.PullRequest.TargetBranch) \
            --pull
        displayName: 'Bey-SAST Scan'
```

### Azure DevOps — API approach

```yaml
- script: |
    SCAN_ID=$(curl -s -X POST http://bey-sast-host:3031/api/scans \
      -H "Content-Type: application/json" \
      -d '{
        "name":   "$(Build.Repository.Name)",
        "mode":   "pr",
        "source": "$(System.PullRequest.SourceBranch)",
        "target": "$(System.PullRequest.TargetBranch)",
        "pull":   true
      }' | jq -r '.scanId')

    while true; do
      RESULT=$(curl -s http://bey-sast-host:3031/api/scans/$SCAN_ID)
      [ "$(echo $RESULT | jq -r '.status')" = "complete" ] && break
      sleep 5
    done

    exit $(echo $RESULT | jq -r '.exitCode')
  displayName: 'Bey-SAST Scan via API'
```

**Exit code behavior:**

| Code | Pipeline result | PR merge |
|------|-----------------|----------|
| `0` | ✅ Success | Allowed |
| `1` | ❌ Failed (threshold) | Blocked |
| `2` | ❌ Failed (engine error) | Blocked |

---

## Output Structure

Scan results are stored in the `/output` Docker volume:

```
/output/
├── index.json                    ← scan manifest
└── <reponame>/
    ├── <branch>/
    │   └── <reponame>_<branch>_<uuid>.sarif
    ├── <tag>/
    │   └── <reponame>_<tag>_<uuid>.sarif
    └── PR-<source>_<target>/
        └── <reponame>_PR-<source>_<target>_<uuid>.sarif
```

SARIF files are fully compliant with SARIF 2.1.0 and can be imported into:
- GitHub Advanced Security
- Azure DevOps (native SARIF upload)
- VS Code SARIF Viewer extension
- Any SARIF-compatible tool

---

## Ports Summary

| Port | Access | Service |
|------|--------|---------|
| `3030` | Browser | Bey Sast Dashboard (nginx) |
| `3031` | API clients / CI/CD | Bey-SAST REST API (Express) |

Both ports are exposed to the host when using the default `docker-compose.yml`.

---

## License

MIT
