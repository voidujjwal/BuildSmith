

https://github.com/user-attachments/assets/c4c7c8c8-f8a0-43a0-b39d-56ee7118daed

<div align="center">

<img src="frontend/public/favicon.svg" alt="BuildSmith logo" width="72" height="72" />

# BuildSmith

**The AI app builder that ships tested code.**

Drop in screenshots or a spec. BuildSmith writes the app in a sandbox, runs its tests, repairs
what fails and deploys it. You approve every stage.

[**Live app**](https://buildsmith.vercel.app) ·
[**Live demo**](https://buildsmith.vercel.app/demo) ·
[**Docs and limits**](https://buildsmith.vercel.app/docs) ·
[**Developer guide**](./DEVELOPER.md) ·
[**Deployment guide**](./DEPLOYMENT.md)

![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)
![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Beanie-47A248?logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Sandbox-Docker-2496ED?logo=docker&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

<img src="docs/assets/landing.webp" alt="BuildSmith landing page: a project in the Test stage, with a repair patch waiting for approval" width="100%" />

</div>

## Demo video

A 40-second tour from requirements to a checked live URL.

<a href="docs/assets/demo.mp4">
  <img src="https://github.com/user-attachments/assets/c4c7c8c8-f8a0-43a0-b39d-56ee7118daed" alt="Play the 40-second BuildSmith demo video" width="100%" />
</a>

<p align="center"><a href="docs/assets/demo.mp4"><b>▶ Watch the demo (MP4, 40 s, 13 MB)</b></a></p>

> [!NOTE]
> **BuildSmith is invite only for now.** It runs on a single instance and gives every project its
> own sandbox container, so accounts are capped to keep runs fast. The
> [live demo](https://buildsmith.vercel.app/demo) is open to everyone and needs no account.

---

## Contents

- [Demo video](#demo-video)
- [What it does](#what-it-does)
- [Features](#features)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Testing and quality](#testing-and-quality)
- [Deployment](#deployment)
- [Security](#security)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## What it does

BuildSmith is a human-in-the-loop progressive web app (PWA). It carries a web-app idea through six
stages, and you can refine, revisit or skip any of them:

| # | Stage | What happens |
|---|---|---|
| 1 | **Requirements** | Screenshots or a written spec become testable requirements you can edit and approve. |
| 2 | **Design** | Screens are generated from the requirements (Google Stitch, with Figma and a local fallback). |
| 3 | **Build** | An agent writes a full-stack app from a fixed, tested template inside a per-project sandbox, then verifies the build. |
| 4 | **Test and repair** | Unit, API and end-to-end suites run. Failures go to a bounded, diff-aware repair agent. |
| 5 | **Deploy** | The frontend and API ship to Vercel (or Render), with data on MongoDB Atlas. |
| 6 | **Live validation** | Checks run against the real URL. A live failure triggers a fix-and-redeploy cycle. |

Every generated app uses the same stack: React, Vite, TypeScript and Tailwind on the front; Node,
Express and Mongoose on the back; Vitest, Jest and Playwright for tests. Keeping the stack fixed is a
big part of why first builds pass.

## Features

- **You approve every stage.** Nothing moves forward without your OK. Jumping back to an earlier
  stage marks the later ones as stale instead of silently overwriting them.
- **Tests are the oracle.** The repair agent can read test files but never write them, so it
  cannot fake a green run.
- **A repair loop that knows when to stop.** At most 5 rounds. It stops after 2 rounds with no
  progress or 2 regressions, and hands the run back to you with what it tried.
- **Isolated sandboxes.** Generated code runs only in a per-project Docker container on an
  internal network, never on the host.
- **Live previews.** Each project gets its own preview hostname, served through a Caddy reverse
  proxy.
- **Real-time progress.** Build, test and deploy logs stream to the browser over WebSockets.
- **Spend tracking.** Model usage is priced per run, with an optional budget cap and a warning at
  80%.
- **Admin panel.** Every setting can be changed at runtime. Secrets are encrypted with Fernet and
  can't be read back.
- **Benchmarks.** An evaluation harness runs 10 reference app specs and shows the results on an
  `/eval` dashboard.

## Architecture

### System overview

```mermaid
flowchart LR
    user([You]) --> web

    subgraph client["Browser"]
        web["React PWA<br/>Vite · TypeScript · Tailwind"]
    end

    subgraph control["Control plane · FastAPI"]
        api["REST API + WebSocket hub"]
        conductor["Conductor<br/>stage state machine"]
        agents["Agents<br/>codegen · testgen · repair"]
        testing["Test runner<br/>parsers · live checks"]
        sbx["Sandbox manager"]
        deployer["Deploy orchestrator"]
        cfg["Layered config<br/>admin DB › env › default"]
    end

    subgraph data["Data"]
        meta[("MongoDB<br/>control plane")]
        appdb[("MongoDB<br/>generated-app DB")]
    end

    subgraph runtime["Per-project runtime · Docker"]
        box["Sandbox container<br/>Node 20 · pnpm · Playwright"]
        proxy["Caddy proxy<br/>*.preview hostnames"]
    end

    subgraph external["External services"]
        llm["Anthropic Claude"]
        design["Google Stitch / Figma"]
        hosting["Vercel · Render"]
        atlas[("MongoDB Atlas")]
    end

    web <-->|HTTPS + WS| api
    api --> conductor
    conductor --> agents & testing & deployer
    agents --> llm
    conductor --> design
    agents & testing --> sbx --> box
    box --> appdb
    proxy --> box
    web -.->|preview| proxy
    deployer --> hosting
    hosting --> atlas
    testing -.->|live validation| hosting
    api --> meta
    cfg --> meta
```

### Stage flow

The **Conductor** (`backend/app/orchestrator/conductor.py`) is the single owner of stage
transitions. It rejects illegal moves before any side effect, opens a cost-tracked `Run`, sends the
work to a stage handler, stores versioned artifacts and emits a realtime event.

```mermaid
flowchart LR
    R[Requirements] --> D[Design] --> B[Build] --> T[Test] --> P[Deploy] --> V[Live validation]
    T -->|failing suite| X{{Repair loop}}
    X -->|patched| T
    X -->|guard tripped| H([Back to you])
    V -->|live failure| F{{Fix and redeploy<br/>max 2 cycles}}
    F --> P
```

Any stage can be **skipped**, **un-skipped** or **refined**. Refining a finished stage marks
everything after it as stale.

### The repair loop

```mermaid
sequenceDiagram
    autonumber
    participant C as Repair controller
    participant A as Repair agent (Claude)
    participant S as Project sandbox
    participant T as Test suites (read-only)

    C->>S: Run full suite
    S-->>C: Failing tests
    loop Up to 5 rounds
        C->>A: Failure + minimal context (diff since last pass, imports)
        A->>S: Patch editable files only, then commit
        S->>T: Re-run the affected suite, then the full suite
        T-->>C: Newly failing, newly passing, still failing
        alt All green
            C-->>C: Done
        else 2 rounds without progress or 2 regressions
            C-->>C: Stop and hand back with a report
        end
    end
```

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, TypeScript 5, Tailwind CSS 3, React Router, Zustand, framer-motion, GSAP, PWA (Workbox) |
| Backend | Python 3.11, FastAPI, Beanie (MongoDB ODM), Pydantic, `uv` |
| AI | Anthropic Claude (Sonnet for code generation and repair, Haiku for routing) |
| Design | Google Stitch over MCP, Figma, with a local fallback |
| Sandbox | Docker SDK; Node 20, pnpm, Playwright Chromium, a test `mongod` |
| Data | MongoDB (control plane and generated-app DB), MongoDB Atlas for deployed apps |
| Deploy targets | Vercel (frontend and API as a function), Render |
| Infrastructure | Docker Compose, Caddy, nginx, Ansible, k3s, Prometheus and Grafana |
| Quality | pytest, Vitest, Testing Library, ruff, black, mypy, ESLint, Prettier, pre-commit |

## Repository layout

```text
backend/
  app/
    api/            FastAPI app factory and admin routes
    orchestrator/   Conductor, requirements drafting, stage handlers (stages/)
    agents/         Codegen, testgen, diff-aware repair, budget and pricing
    testing/        Test runner, result parsers, live-URL validation
    sandbox/        Per-project Docker sandbox: exec, files, git, previews
    deploy/         Infra analyzer, Vercel and Render providers, Atlas provisioning
    design/         Stitch, Figma and fallback design providers
    realtime/       WebSocket hub
    auth/           Sign-in, sessions, rate limits
    core/           Layered config, limits, logging, metrics, cost routing
    db/             Beanie models and repositories
frontend/
  src/features/     One folder per area: requirements, design, build, testing,
                    deploy, ide, admin, eval, demo, landing, docs, ...
templates/
  app-skeleton/     The fixed-stack template every generated app starts from
sandbox/            Dockerfile for the per-project sandbox image
infra/              docker-compose, Caddy, nginx, Ansible, k8s, monitoring
eval/               10 benchmark app specs and their results
docs/               Runbooks, threat model, hardening checklist, DevOps guide
```

## Getting started

### Prerequisites

- **Docker** (Colima or Docker Desktop)
- **[uv](https://docs.astral.sh/uv/)**, which installs and manages Python 3.11
- **Node 20** and **pnpm 9** (run `corepack enable` once to pin pnpm)
- An **Anthropic API key** for code generation, build and repair

### Quick start with Docker Compose

```bash
git clone https://github.com/voidujjwal/BuildSmith.git
cd BuildSmith
make install          # backend (uv sync) + frontend (pnpm install)
make sandbox-build    # the image generated apps run in (about 1.8 GB, built once)
make dev              # api + web + both MongoDBs + Caddy proxy
make seed             # first run only, in a second terminal
```

Create a `.env` file in the repository root first. At minimum set `FERNET_KEY` and
`ANTHROPIC_API_KEY`. Generate a Fernet key with:

```bash
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

| Service | URL |
|---|---|
| Web app | http://localhost:5173 |
| API health | http://localhost:8000/health |
| Preview proxy | http://localhost |

Prefer running the API and web app directly on your machine? See
[**Host mode** in the developer guide](./DEVELOPER.md#1-section-a--host-mode-2-terminals--brew-mongodb).

### Useful commands

| Command | What it does |
|---|---|
| `make dev` / `make down` / `make logs` | Start, stop and tail the local stack |
| `make host-deps` | Start only the generated-app DB and the preview proxy |
| `make test` | Backend pytest + frontend Vitest |
| `make lint` | ruff, black, mypy, ESLint, Prettier and tsc |
| `make fmt` | Auto-format both apps |
| `make check-env` | Fail if code reads `os.environ` outside the config layer |
| `make skeleton-verify` | Install, build and test the app template |
| `make demo-seed` | Load the demo projects |

Run `make help` for the full list.

## Configuration

Settings resolve in layers: **admin panel (database) › environment (`.env`) › code default.**
Every key is defined in [`backend/app/core/config.py`](./backend/app/core/config.py) and can be set
in either place. Three keys are environment-only because they are read before the admin layer
exists: `MONGODB_URI`, `BuildSmith_META_DB` and `FERNET_KEY`.

| Feature | Needs | Without it |
|---|---|---|
| Auth, projects, requirements | A reachable `MONGODB_URI` | The API won't start |
| Encrypted secrets and `/admin` | `FERNET_KEY` | Secrets can't be stored |
| Code generation, build, repair | `ANTHROPIC_API_KEY` | Those stages can't run |
| Design | `STITCH_API_KEY` | Falls back along `DESIGN_FALLBACK_CHAIN` |
| Build, preview, test, repair | Docker + `make sandbox-build` | "Sandbox runtime unavailable" |
| Deploy | `VERCEL_TOKEN` | Deploy is refused |
| Deployed app database | `APP_DB_CLUSTER_URI` set to an Atlas URI | Deploy refuses a localhost URI |

The defaults a new instance runs with (upload sizes, rate limits, sandbox size, stage time limits)
are listed on the [docs page](https://buildsmith.vercel.app/docs). The full variable reference is in
the [developer guide](./DEVELOPER.md#3-variables). Never commit `.env`.

## Testing and quality

```bash
make test             # everything
cd backend && uv run pytest
cd frontend && pnpm test
```

- **Backend:** pytest. Docker-dependent integration tests are opt-in and skipped by default.
- **Frontend:** Vitest and Testing Library, next to each feature.
- **Generated apps:** the template ships with Vitest, Jest with supertest, and Playwright suites.
- **Benchmarks:** [`eval/specs/`](./eval/specs) holds 10 reference apps (todo list, kanban board,
  expense tracker, issue tracker and more). Results show up on the `/eval` dashboard.
- **Static checks:** ruff, black, mypy, ESLint, Prettier and `tsc`, wired into
  [pre-commit](./.pre-commit-config.yaml).

## Deployment

| Part | Where it runs |
|---|---|
| Frontend | Vercel |
| Control-plane API | Oracle Cloud ARM VM, as a container image from GHCR, behind nginx with TLS |
| Provisioning | Ansible (`infra/ansible`), with optional k3s and a Prometheus and Grafana stack |
| Generated apps | Vercel or Render, with data on MongoDB Atlas |

Step-by-step setup (secrets, DNS, wildcard preview certificates, seeding the admin user) is in
[**DEPLOYMENT.md**](./DEPLOYMENT.md). More detail is in [`docs/devops/`](./docs/devops/README.md).

## Security

- Untrusted generated code runs only inside per-project sandboxes on an internal Docker network.
- Secrets set in `/admin` are encrypted with Fernet and are write-only.
- Sign-in attempts are limited to 30 a minute per address. Costly actions (model calls, sandbox
  commands, test runs, deploys) are limited to 20 a minute per user.
- Uploads are size-checked before they are read.
- See the [threat model](./docs/threat-model.md) and the
  [hardening checklist](./docs/hardening-checklist.md).

## Documentation

| Document | For |
|---|---|
| [DEVELOPER.md](./DEVELOPER.md) | Running every stage locally, all variables |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Production setup and CI/CD |
| [AGENTS.md](./AGENTS.md) | Context and rules for coding agents working in this repo |
| [docs/pwa.md](./docs/pwa.md) | Offline and caching behaviour of the PWA |
| [docs/demo-runbook.md](./docs/demo-runbook.md) | Running the demo |
| [docs/threat-model.md](./docs/threat-model.md) | Security model |
| [templates/app-skeleton](./templates/app-skeleton/README.md) | The generated-app template |

## Contributing

1. Branch from `main`.
2. Keep changes small, and ship every change with tests.
3. Run `make lint` and `make test` before you open a pull request.
4. Write commit messages as [Conventional Commits](https://www.conventionalcommits.org/), for
   example `feat(docs): add a limits page`.

Please don't put app-specific code in `templates/app-skeleton/`. Don't let the repair agent write
to test files, and don't weaken the repair-loop guards. [AGENTS.md](./AGENTS.md) explains why.

## License

[MIT](./LICENSE) © 2026 BuildSmith team.
