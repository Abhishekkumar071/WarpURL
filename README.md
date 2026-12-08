# WarpURL — Full-Stack URL Shortener & Analytics Studio

![Java](https://img.shields.io/badge/Java-25-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.0.3-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)
![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Caffeine](https://img.shields.io/badge/Cache-Caffeine-D95D39?style=for-the-badge)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)

> **WarpURL** is a production-ready URL shortening, printable QR card, and visitor analytics platform. Designed around a **read-heavy architecture**, it serves cached `HTTP 302` redirects in under **5ms** while recording device, OS, browser, and referrer insights asynchronously in the background.

📘 **New!** Want a beginner-friendly deep dive for **system design & backend interviews**?  
Read the illustrated handbook: **[WarpURL System Design & Interview Guide (PDF)](./docs/WarpURL_System_Design_and_Interview_Guide.pdf)**

---

## Interactive Quick Navigation

- [1. System Architecture & Latency Pipeline](#1-system-architecture--latency-pipeline)
- [2. Key Features](#2-key-features)
- [3. Technology Stack](#3-technology-stack)
- [4. Interactive Setup & Run Guides (Windows / macOS / Linux / Docker)](#4-interactive-setup--run-guides)
- [5. Cloud Deployment Guide (Render Docker Backend + Vercel Frontend)](#5-cloud-deployment-guide-render--vercel)
- [6. Interactive API Explorer](#6-interactive-api-explorer)
- [7. Automated Verification & Tests](#7-automated-verification--tests)

---

## 1. System Architecture & Latency Pipeline

URL shorteners experience roughly **100x–1000x more reads than writes**. WarpURL keeps redirects instantaneous by separating the hot read path from database telemetry writes:

```mermaid
flowchart LR
    Visitor["Visitor Click (GET /{shortUrl})"] --> Rate["RateLimitFilter (Lock-Free TokenBucket)"]
    Client["React 18 Studio (JWT Bearer)"] --> JWT["JwtAuthenticationFilter"] --> Rate

    Rate -->|"300/min per IP"| Redir["RedirectController"]
    Rate -->|"Auth / Shorten / Read Quotas"| API["UrlMappingController & AuthController"]

    Redir -->|"O(1) Lookup (<5ms)"| Cache["Caffeine L1 Cache (50,000 entries, 24h TTL)"]
    Cache -.->|"Cache Miss"| DB[("PostgreSQL (B-tree Indexed)")]
    Redir -->|"Immediate HTTP 302 Found"| Visitor

    Redir -.->|"Async UrlClickedEvent"| Pool["@Async telemetryExecutor (5-25 threads)"]
    Pool -->|"Atomic increment + metadata"| DB
    API --> Hash["MurmurHash3 + Base62 + ZXing QR"] --> DB
```

<details>
<summary><strong>Click to expand: Why this architecture scales cleanly</strong></summary>

1. **Zero-Blocking Redirects (`<5ms`):** `RedirectController` resolves cached `CachedUrlTarget` objects from Caffeine without touching PostgreSQL on cache hits.
2. **Asynchronous Telemetry (`AsyncConfig`):** Click events publish onto `telemetryExecutor` (`core=5`, `max=25`, `queue=1000`, `CallerRunsPolicy`) where `UserAgentParser` extracts **Device**, **OS**, **Browser**, **Referer**, and proxy-aware IP (`X-Forwarded-For`), running an atomic DB click increment.
3. **Cache Consistency (`@CacheEvict`):** Pausing, editing, or soft-deleting a link immediately evicts it from Caffeine so disabled or expired links instantly return `404 Not Found` or `410 Gone`.
4. **Tiered Lock-Free Rate Limiting (`TokenBucket`):** Custom `AtomicReference` Compare-And-Swap buckets isolate traffic across 4 tiers (`AUTH`, `SHORTEN`, `API_READ`, `PUBLIC_REDIRECT`) returning `429` JSON with `Retry-After` headers.

</details>

---

## 2. Key Features

| Area | What Is Implemented |
| :--- | :--- |
| **Authentication & Sandbox** | JWT stateless login (username **or** email), BCrypt password hashing, strict duplicate email/username checks, and **1-Click Live Sandbox** (`demo_user`) pre-seeded with realistic sample links & telemetry. |
| **URL Lifecycle & Custom Slugs** | Generate collision-safe **MurmurHash3 + Base62** short codes or claim custom aliases (`3–30` chars), set titles, schedule automatic expiration (`410 Gone`), pause/resume (`active`), and soft-delete (`deleted`). |
| **Warm Paper Studio UI** | Balanced widescreen layout (`Cards` 2-column bordered view & `Rows` view), real-time short-link preview chip while typing, keyboard shortcuts (`/` search, `c` create), and `Warm linen` / `Charcoal` printable **QR Share Cards** (`SVG` & `PNG`). |
| **4-Dimension Insights** | Account-wide **Insights** bento & per-link modal with `7/14/30` day Recharts graphs, plain-English traffic summaries, Top Performing Links leaderboard, and custom vector icons for every **Device, OS, Browser, and Referrer**. |

---

## 3. Technology Stack

- **Backend:** Java 25, Spring Boot `4.0.3`, Spring Security, JJWT `0.13.0`, Spring Data JPA / Hibernate, HikariCP (`WarpHikariCP`), Caffeine Cache, Google ZXing `3.5.3`, Spring Boot Actuator
- **Database:** PostgreSQL 17 (with composite B-tree indexes on `url_mapping` and `click_event`, plus H2 in-memory profile for isolated tests)
- **Frontend:** React 18, Vite 5, Tailwind CSS 3, Recharts 2, Axios (with 429 cooldown interceptor), Lucide Icons, React Hot Toast
- **DevOps & Hosting:** Multi-stage Docker (`eclipse-temurin:25-jdk` → `eclipse-temurin:25-jre`), Render Web Service (Docker), Vercel (Static SPA with `vercel.json`)

---

## 4. Interactive Setup & Run Guides

Choose your environment below to expand exact copy-paste instructions:

### Step 0: Configure Environment Variables (Required Once)

1. Copy `WarpURL-sb/.env.example` → `WarpURL-sb/.env` and set your PostgreSQL URL, credentials, 256-bit `JWT_SECRET`, and `FRONTEND_URL`:
   ```properties
   SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/url_shortener_db
   SPRING_DATASOURCE_USERNAME=postgres
   SPRING_DATASOURCE_PASSWORD=your_password
   JWT_SECRET=replace_with_at_least_64_hex_characters_random_secret_key_here
   FRONTEND_URL=http://localhost:3000,http://localhost:5173
   ```
2. Copy `WarpURL-react/.env.example` → `WarpURL-react/.env`:
   ```env
   VITE_API_URL=http://localhost:8080
   ```

---

<details open>
<summary><strong>Option A: Run Locally on Windows Command Prompt (cmd.exe)</strong></summary>

**Terminal 1 — Start Spring Boot Backend (`http://localhost:8080`):**
```bat
cd /d C:\Users\abhis\Desktop\WarpURL\WarpURL-sb
set JAVA_HOME=C:\Program Files\Java\jdk-25
mvnw.cmd spring-boot:run
```

**Terminal 2 — Start React Frontend (`http://localhost:3000`):**
```bat
cd /d C:\Users\abhis\Desktop\WarpURL\WarpURL-react
npm install
npm run dev
```

Open **`http://localhost:3000`** in your browser and click **Try live sandbox** (or register your own account).

</details>

<details>
<summary><strong>Option B: Run Locally on macOS / Linux</strong></summary>

**Terminal 1 — Backend:**
```bash
cd WarpURL-sb
./mvnw spring-boot:run
```

**Terminal 2 — Frontend:**
```bash
cd WarpURL-react
npm install
npm run dev
```

</details>

<details>
<summary><strong>Option C: Run Backend in Docker Locally</strong></summary>

```bash
cd WarpURL-sb
docker build -t warpurl-api .
docker run -p 8080:8080 --env-file .env warpurl-api
```

Verify health check:
```bash
curl http://localhost:8080/actuator/health
```

</details>

---

## 5. Cloud Deployment Guide (Render + Vercel)

**Yes — this repository is Docker-ready for Render (Backend) and direct deployment on Vercel (Frontend):**
- `WarpURL-sb/Dockerfile` builds a multi-stage Java 25 container automatically (`server.port=${PORT:8080}` + `server.forward-headers-strategy=framework` + `-XX:MaxRAMPercentage=75.0` tuned for free/starter 512 MB containers, plus `.dockerignore`).
- *(Note: Pre-built images are not pushed to Docker Hub; Render builds straight from `WarpURL-sb/Dockerfile` automatically on push.)*
- `WarpURL-react/vercel.json` includes SPA route rewrites so refreshing `/dashboard` or `/auth` on Vercel works cleanly.

<details>
<summary><strong>Step-by-Step: Deploy Backend on Render (Docker) & Frontend on Vercel</strong></summary>

### 1. Deploy Backend on Render
1. In Render Dashboard, select **New + → Web Service** and connect your GitHub repository.
2. Configure:
   - **Root Directory:** `WarpURL-sb`
   - **Language / Runtime:** **Docker** (automatically detects `WarpURL-sb/Dockerfile`)
   - **Health Check Path:** `/actuator/health`
3. Add Environment Variables in Render:
   - `SPRING_DATASOURCE_URL`: `jdbc:postgresql://<host>/<db>?sslmode=require` *(must start with `jdbc:postgresql://`)*
   - `SPRING_DATASOURCE_USERNAME`: your PostgreSQL user
   - `SPRING_DATASOURCE_PASSWORD`: your PostgreSQL password
   - `JWT_SECRET`: random 64+ hex char secret
   - `FRONTEND_URL`: `https://your-app.vercel.app` *(wildcard `https://*.vercel.app` is also included by default, trailing slashes are automatically trimmed)*
   - *(Optional after first successful DB boot)* `SPRING_JPA_DDL_AUTO`: `validate` *(speeds up Render free-tier cold starts even further)*

### 2. Deploy Frontend on Vercel
1. In Vercel Dashboard, select **Add New → Project** and import your GitHub repository.
2. Configure:
   - **Root Directory:** `WarpURL-react`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build` · **Output Directory:** `dist`
3. Add Environment Variable in Vercel:
   - `VITE_API_URL`: `https://your-render-service.onrender.com` *(no trailing slash)*
4. Deploy Vercel, copy your live `https://...vercel.app` domain back into Render's `FRONTEND_URL` env var, and redeploy Render if needed.

</details>

---

## 6. Interactive API Explorer

<details>
<summary><strong>Public Auth Endpoints (/api/auth/public/* — 20 req/min per IP)</strong></summary>

| Method | Endpoint | Body / Behavior |
| :--- | :--- | :--- |
| `POST` | `/api/auth/public/register` | `{ "username", "email", "password" }` — validates min lengths and uniqueness (`400` JSON on duplicates). |
| `POST` | `/api/auth/public/login` | `{ "username", "password" }` — accepts **username or email**, returns `{ token, username, email }`. |
| `POST` | `/api/auth/public/demo-login` | Provisions/reuses `demo_user`, seeds sample links & telemetry safely, returns JWT + profile. |

</details>

<details>
<summary><strong>Authenticated Link Management (/api/urls/* — Bearer JWT Required)</strong></summary>

| Method | Endpoint | Description | Rate Tier |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/urls/shorten` | Create short link (`originalUrl`, optional `customAlias`, `title`, `expiresAt`). Validates `http/https`. | `SHORTEN` (30/min/user) |
| `GET` | `/api/urls/myurls` | Paginated search & sort (`page`, `size` `[1..50]`, `search`, `sort=newest\|oldest\|clicks`). | `API_READ` (120/min/user) |
| `PATCH` | `/api/urls/{shortUrl}` | Edit `title`, `originalUrl`, `expiresAt`, `clearExpiration`, or `active`; evicts Caffeine cache. | `API_READ` |
| `DELETE` | `/api/urls/{shortUrl}` | Owner-verified soft delete (`deleted = true`) and cache eviction. | `API_READ` |
| `GET` | `/api/urls/{shortUrl}/qr` | Export crisp QR code (`format=svg\|png`, `size` clamped `[120..1024]`) with 1-day `Cache-Control`. | `API_READ` |

</details>

<details>
<summary><strong>Analytics & Insights Endpoints (/api/urls/analytics/*)</strong></summary>

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/urls/analytics/overview?days=30` | User-wide totals (`totalLinks`, `activeLinks`, `totalAllTimeClicks`, `periodClicks`), daily trend, 4D breakdowns, and Top 5 Performing Links. |
| `GET` | `/api/urls/analytics/{shortUrl}/summary` | Per-link daily timeline plus **Devices**, **Operating Systems**, **Browsers**, and **Top Referrers** counts/percentages. |
| `GET` | `/api/urls/analytics/{shortUrl}` | Daily click series filtered by `startDate` & `endDate` (`yyyy-MM-ddTHH:mm:ss`). |
| `GET` | `/api/urls/totalClicks` | Aggregate daily click counts across all owned links by date range. |

</details>

<details>
<summary><strong>Public Redirect & Monitoring Endpoints</strong></summary>

| Method | Endpoint | Description | Rate Tier |
| :--- | :--- | :--- | :--- |
| `GET` | `/{shortUrl}` | Sub-5ms cached lookup → `302 Found` (`Location`), `404` if paused/deleted, or `410 Gone` if expired. Records telemetry async. | `PUBLIC_REDIRECT` (300/min/IP) |
| `GET` | `/actuator/health` | Liveness/DB status probe (exempt from rate limits). | Unlimited |

</details>

---

## 7. Automated Verification & Tests

Run all verification suites locally:

```bat
:: 1. Backend Spring context + JUnit test (uses H2 in-memory profile)
cd /d C:\Users\abhis\Desktop\WarpURL\WarpURL-sb
set JAVA_HOME=C:\Program Files\Java\jdk-25
mvnw.cmd test

:: 2. Frontend production bundle check
cd /d C:\Users\abhis\Desktop\WarpURL\WarpURL-react
npm run build
```

*(Repo also supports an optional local `verification-tests/` suite for algorithmic Base62/MurmurHash3 checks, live Tomcat HTTP integration tests, and UI component contracts.)*
