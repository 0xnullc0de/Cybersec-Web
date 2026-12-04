# 0xnullc0de — Offensive Security Portfolio & Writeup Vault

**Engineering, Architecture & Client Handover Documentation**

| Field | Value |
|---|---|
| **Client / Brand** | 0xnullc0de (Maxwell Wachira) |
| **Production URL** | `https://0xnullc0de.vercel.app/` |
| **Repository** | `0xnullc0de/Cybersec-Web` |
| **Framework** | Next.js `14.2.35` (App Router, TypeScript `5.6.3`) |
| **Database & Storage** | Supabase (PostgreSQL + Row-Level Security + Storage Buckets) |
| **Hosting & Edge** | Vercel |
| **Project Duration** | September 10, 2026 – December 4, 2026 (`52` commits across `8` delivery phases) |
| **Document Status** | Final Production Handover (`6fee728`) |

---

## 1. Executive Summary

The **0xnullc0de Offensive Security Portfolio & Writeup Vault** is a full-stack cybersecurity research platform built to publish Hack The Box (HTB), HTB Pro Labs, TryHackMe, and CTF machine walkthroughs, offensive security field notes (TIL), custom tooling, and verified certifications.

Unlike a static blog, the platform enforces **server-side CTF ethics compliance**:
- **Active / Unretired machines & HTB Pro Labs** expose only initial reconnaissance previews publicly while keeping full exploitation chains, vectors, summaries, images, and PDFs gated behind server-side `bcrypt` passphrase verification.
- **Retired machines** automatically unlock based on `is_retired` or `retirement_date <= now()`.
- **Locked Field Notes (TIL Vault)** keep sensitive red-team tradecraft protected behind the same server-side passphrase mechanism.
- An **AI-Assisted Notion Publishing Pipeline** (powered by Notion API + Gemini models) transforms raw lab notes into structured, publication-grade walkthroughs with automatic image/GIF re-hosting, dark-mode PDF export, MITRE ATT&CK / kill-chain extraction, and interactive Mermaid diagrams.

---

## 2. System Architecture

```mermaid
flowchart TB
    Visitor["Public Visitor / Recruiter / Googlebot"]
    Operator["Site Owner / Admin"]

    subgraph Vercel["Vercel Edge & Next.js 14 App Router"]
        PublicUI["Public Pages: /, /writeups, /til, /tools, /about"]
        AdminUI["Hidden Ops Console: /ops-console-8f3c9a"]
        PublicAPI["Public & Unlock APIs: /api/writeups, /api/til, /api/tools, /api/certificates"]
        AdminAPI["Protected Admin APIs: /api/admin/*, /api/sync/notion*"]
        AuthGuard["Auth & Rate Limit Layer (src/lib/auth.ts, src/lib/rateLimit.ts)"]
    end

    subgraph Supabase["Supabase Backend"]
        SafeViews["Safe Public Views: writeups_public, til_notes_public"]
        ProtectedTables["RLS-Protected Tables: writeups, til_notes, tools, certificates"]
        Buckets["Storage Buckets: writeup-images, writeup-pdfs"]
    end

    subgraph External["External Integrations"]
        NotionWriteups["Notion Writeups Workspace"]
        NotionNotes["Notion Notes Workspace"]
        Gemini["Google Gemini API (AI Refiner)"]
    end

    Visitor --> PublicUI
    PublicUI --> PublicAPI
    PublicAPI -->|anon key| SafeViews
    PublicAPI -->|service_role on valid passphrase| ProtectedTables

    Operator --> AdminUI
    AdminUI -->|HttpOnly Signed Session Cookie| AdminAPI
    AdminAPI --> AuthGuard
    AuthGuard -->|service_role| ProtectedTables
    AuthGuard --> Buckets
    AdminAPI --> NotionWriteups
    AdminAPI --> NotionNotes
    AdminAPI --> Gemini
```

### Core Architectural Principles
1. **Zero-Trust Public Read Layer:** Public endpoints and Server Components query `writeups_public` and `til_notes_public` (with `security_invoker = false`), ensuring `password_hash`, `unlock_password`, locked note contents, and active machine exploitation chains never leave the database before verification.
2. **Server-Side Gatekeeping:** Active writeups and locked TIL notes are unlocked exclusively via `POST /api/writeups/[slug]/unlock` and `POST /api/til/[id]/unlock` using `bcrypt.compare` and per-IP sliding-window rate limiting.
3. **Graceful Static Fallbacks:** Public pages include sanitized fallback datasets (`src/data/*`) in case of transient database outages, with active walkthrough secrets stripped from client bundles.
4. **Defense-in-Depth Admin Isolation:** The admin panel is served from a non-discoverable route (`/ops-console-8f3c9a`), authenticated via HMAC-SHA256 signed `HttpOnly; SameSite=Strict` cookies, and guarded by strict Content Security Policy (CSP) and `noindex` headers.

---

## 3. Technology Stack & Dependencies

| Layer | Technology / Package | Version | Purpose |
|---|---|---|---|
| **Framework** | `next` | `^14.2.15` (`14.2.35` installed) | App Router SSR, RSC, API Routes, Metadata/Sitemap |
| **UI Runtime** | `react`, `react-dom` | `^18.3.1` | Interactive client components & hydration |
| **Language** | `typescript` | `^5.6.3` | End-to-end type safety (`src/types/index.ts`) |
| **Styling** | `tailwindcss`, `clsx`, `tailwind-merge` | `^3.4.14` | Dark-mode cyberpunk UI system |
| **Icons & Motion** | `lucide-react`, `framer-motion`, `canvas-confetti` | `^0.453.0`, `^11.11.9`, `^1.9.3` | Terminal UI icons, transitions, unlock feedback |
| **Database & Storage** | `@supabase/supabase-js` | `^2.115.0` | PostgreSQL queries & Supabase Storage media hosting |
| **CMS Integration** | `@notionhq/client` | `^5.26.0` | Dual-workspace Notion block extraction |
| **AI Refinement** | Google Gemini REST API | — | `src/lib/sync/aiRefiner.ts` walkthrough & note structuring |
| **Cryptography** | `bcryptjs`, Node `crypto` | `^3.0.3` | Passphrase hashing, HMAC-SHA256 session tokens, CSPRNG keys |
| **PDF Generation** | `pdfkit` | `^0.20.2` | Automated dark-mode dossier PDF compilation |
| **Diagrams** | Mermaid ESM (`10.9.1` via jsDelivr) | `10.9.1` | Client-side protocol & attack-flow SVG rendering |

---

## 4. Development Timeline & Milestones

The project was delivered iteratively across **8 structured phases** between **September 10, 2026** and **December 4, 2026**:

### Phase 1: Core Platform, Database & Notion Sync Foundation (Sep 10 – Sep 11, 2026)
- **`2026-09-10` (`a1d2bd1`)** — Initialized Next.js 14 application, cyberpunk dark-mode design system, Supabase backend schema (`0001_writeups_backend.sql`), Notion sync engine (`src/lib/sync/notionSync.ts`), and dark-mode PDF generator (`src/lib/pdf/generateWriteupPdf.ts`).
- **`2026-09-10` (`6a7659c`, `ff0db00`, `c741869`, `210a9cb`)** — Built the Admin Console with password vault, selective Notion page import, HTB Pro Labs gating, child-page recursion guard, writeup editing, foothold/privesc vector fields, and certificate management.
- **`2026-09-10` (`6ec3de4`, `504b24c`, `71d43bb`, `724fa48`)** — Added `sitemap.xml`, `robots.txt`, OpenGraph metadata, Google Search Console verification, social links in `siteConfig.ts`, and forced uncached dynamic rendering on writeup routes.
- **`2026-09-11` (`d5202d6`, `a94d1ed`, `acad873`)** — Fixed duplicate `notion_page_id` re-import constraints, unclosed markdown code fences, and strict `extractReconPreview` boundaries.

### Phase 2: Active Lab Privacy, Certificates & TIL Admin (Sep 25, 2026)
- **`2026-09-25` (`5bfb9f9`, `fc089a7`)** — Hid attack vectors and `Introduction` sections on active (unretired) machines, removed terminal line numbers for clean copy-pasting, linked Pro Labs certificates to locked writeups, and added TIL notes admin with image uploads.
- **`2026-09-25` (`451b67c`, `40062f4`)** — Made Notion status & sitemap dynamic to eliminate build-time fetch failures; added certificate PDF upload and embedded modal viewing (`CertCard.tsx`).

### Phase 3: UX Upgrades, Tools Showcase & Automated Kill-Chain (Oct 25 – Nov 1, 2026)
- **`2026-10-25` (`22f924a`, `cb1c7ab`, `cc2c64e`, `32906df`)** — Added `Insane` difficulty filter, dynamic searchable tag filtering, sticky `TableOfContents`, terminal copy feedback, and print CSS rules preventing split code blocks/images during PDF export.
- **`2026-10-25` (`d4e1c31`, `e8bfc22`, `b825aa4`)** — Built the Custom Security Tools showcase (`/tools`, `0002_tools_table.sql`, `/api/tools`) with admin CRUD and automated MITRE ATT&CK matrix + kill-chain flow visualization (`AttackFlowAndMitre.tsx`) across all writeups.
- **`2026-10-25` (`6862782`, `fb57c20`)** — Updated Twitter link and hardened certificate deletion/fallback ID handling.
- **`2026-11-01` (`5b79350`)** — Synchronized passphrase unlock state dynamically with `TableOfContents`, `DownloadButtons`, MITRE matrix, and attack flow components.

### Phase 4: AI Writeup Refiner Integration (Nov 18 – Nov 21, 2026)
- **`2026-11-18` (`49f482b`, `c58816d`, `4257bed`, `b98901f`, `406a819`)** — Created `src/lib/sync/aiRefiner.ts` using resilient Gemini Flash models with unified command-output terminal formatting, side-by-side raw vs. AI visual comparison modal, and dynamic `GEMINI_API_KEY` resolution.
- **`2026-11-19` (`5137973`, `0a58def`, `3c1ca09`, `8ae072c`, `01af1fd`, `6ffece3`, `e24f736`, `6410bf5`)** — Refined prompting to follow `0xdf`-style analytical walkthroughs (command-first, explanation-after, verbatim outputs, zero truncation, `maxOutputTokens: 32768`, 503 retry, dynamic machine name resolution, auto-populated metadata).
- **`2026-11-21` (`6be2669`)** — Added custom author directives input in the Admin UI & comparison modal so the author can steer AI explanations per writeup.

### Phase 5: TIL Notes Vault & Grid Redesign (Nov 25, 2026)
- **`2026-11-25` (`b136d79`, `64b27d0`, `6de4bf3`, `cf2f0a6`)** — Added dedicated Notion Notes workspace sync (`src/lib/sync/notionNotesSync.ts`), locked TIL Vault schema (`0003_til_notes_notion_vault.sql`), GIF/media re-hosting, and direct Notion URL/page ID import.
- **`2026-11-25` (`df74420`)** — Redesigned `/til` from inline timeline cards into a 3-column grid with Grid/List toggle (`TilCard.tsx`) and dedicated `/til/[slug]` detail pages (`TilDetailView.tsx`) with passphrase unlock.

### Phase 6: Diagrams, Legacy Migration & SEO Overhaul (Nov 25 – Nov 26, 2026)
- **`2026-11-25` (`5c67e86`, `cc6f3be`, `d4719ff`)** — Built `MermaidDiagram.tsx` for dark-mode protocol/attack flow diagrams, added mandatory diagram instructions to `aiRefiner.ts`, updated SEO branding/JSON-LD Schema (`Person` + `WebSite`) for `0xnullc0de` / `Maxwell Wachira`, added `scripts/migrate-old-writeups.mjs` (migrating 10 legacy Jekyll writeups), and replaced flat search filtering with relevance-weighted scoring on `/writeups` and `/til`.
- **`2026-11-26` (`6318a3e`)** — Added explicit `<link rel="canonical" href="https://0xnullc0de.vercel.app/" />` in `src/app/layout.tsx` to resolve Google Search Console canonical detection.

### Phase 7: Interactive Image Viewer (Nov 26, 2026)
- **`2026-11-26` (`d27f56c`)** — Built `src/components/ui/ImageLightbox.tsx` (1x–800% scroll-wheel & pinch-to-zoom, click-drag panning, double-click zoom toggle, keyboard Escape close) and integrated it into `MarkdownRenderer.tsx`.

### Phase 8: Full Security Audit & Production Hardening (Dec 4, 2026)
- **`2026-12-04` (`2236972`, `6fee728`)** — Conducted full-codebase vulnerability audit and remediated all Critical, High, and Medium issues:
  - Replaced hardcoded `'nulbyt3-root'` fallback with fail-closed `ADMIN_PASSWORD` / `ADMIN_PASSWORD_HASH` authentication and HMAC-SHA256 `HttpOnly; SameSite=Strict` cookies (`src/lib/auth.ts`).
  - Added server-side rate limiting (`src/lib/rateLimit.ts`) on admin login and writeup/TIL unlock endpoints.
  - Locked down all previously unauthenticated endpoints (`/api/admin/upload-image`, `/api/certificates`, `/api/tools`, `/api/sync/notion`, `/api/sync/notion/status`).
  - Created `0004_security_rls_lockdown.sql` re-enabling RLS on `til_notes`, `tools`, `certificates`, and `writeups`, revoking direct `anon` access to sensitive tables, and redacting active writeup PDFs/images in `writeups_public`.
  - Fixed Mermaid Stored XSS (`securityLevel: 'strict'` + DOMPurify-style SVG node/attribute sanitization), sanitized all rendered URLs (`src/lib/url.ts`), removed client-bundled active writeup secrets, added CSP/HSTS/Permissions-Policy headers (`vercel.json`), relocated the admin panel from `/admin` to `/ops-console-8f3c9a`, and fixed Pro Lab retirement guards and TIL slug cache revalidation.

---

## 5. Application Routes & Feature Map

### Public Frontend Routes
| Route | Source File | Purpose |
|---|---|---|
| `/` | `src/app/page.tsx` | Hero, operator stats strip, featured writeups, simulated interactive terminal, recent TIL notes, cert CTA |
| `/writeups` | `src/app/writeups/page.tsx` | Searchable, relevance-ranked writeup vault with platform, difficulty, status, and tag filters (Grid/List) |
| `/writeups/[slug]` | `src/app/writeups/[slug]/page.tsx` | Writeup detail view with sticky TOC, MITRE/Kill-Chain matrix, Markdown + Mermaid + Image Lightbox, RetirementGate, MD/PDF export |
| `/til` & `/til/vault` | `src/app/til/page.tsx`, `src/app/til/vault/page.tsx` | 3-column TIL field notes index with Public / Vault Locked tabs, category filter, and relevance search |
| `/til/[slug]` | `src/app/til/[slug]/page.tsx` | Individual TIL note viewer with passphrase unlock (`TilDetailView.tsx`) |
| `/tools` | `src/app/tools/page.tsx` | Custom offensive security tools showcase with category filters and linked writeups |
| `/about` | `src/app/about/page.tsx` | Operator bio, specialization matrix, PGP fingerprint, certifications & HTB Pro Labs (`CertificationsList.tsx`) |
| `/sitemap.xml` | `src/app/sitemap.ts` | Dynamic XML sitemap querying `writeups_public` and `til_notes_public` |
| `/robots.txt` | `src/app/robots.ts` | Crawler directives allowing public pages and disallowing `/admin`, `/api/admin`, `/api/sync` |

### Hidden Admin Route
| Route | Source File | Purpose |
|---|---|---|
| `/ops-console-8f3c9a` | `src/app/ops-console-8f3c9a/page.tsx` | Protected management console: Passwords Vault, Writeups CRUD, New Writeup Studio, Certifications Manager, TIL Notes & Notion Notes Hub, Tools Manager, Notion Writeups Sync + AI Refiner |

---

## 6. Database Schema & Migrations

All database migrations live in `supabase/migrations/` and must be applied in numerical order:

1. **`0001_writeups_backend.sql`** — Creates `public.writeups`, `public.certificates`, `writeups_public` view, `set_updated_at()` trigger, and public storage buckets (`writeup-images`, `writeup-pdfs`).
2. **`0002_tools_table.sql`** — Creates `public.tools` with category, language, tags, `github_url`, `related_writeup_slug`, and initial tool records.
3. **`0003_til_notes_notion_vault.sql`** — Creates/extends `public.til_notes` with `is_locked`, `password_hash`, `unlock_password`, `notion_page_id`, `notion_last_edited_time`, and `til_notes_public`.
4. **`0004_security_rls_lockdown.sql`** — **Production security baseline:**
   - Enables RLS on `til_notes`, `tools`, `certificates`, and `writeups`.
   - Revokes `anon`/`authenticated` direct access on `til_notes` and `writeups`; restricts all writes to `service_role`.
   - Recreates `til_notes_public` and `writeups_public` with `security_invoker = false`, ensuring locked note contents, password hashes, and active/Pro Lab `pdf_path`/`image_paths`/`summary`/attack vectors are redacted at the database view layer.

---

## 7. API Reference

### Public & Unlock Endpoints
| Method & Path | Auth | Rate Limit | Description |
|---|---|---|---|
| `GET /api/writeups` | Public | — | Returns sanitized writeups from `writeups_public` |
| `GET /api/writeups/[slug]` | Public | — | Returns sanitized single writeup |
| `POST /api/writeups/[slug]/unlock` | Passphrase (`bcrypt`) | 8 req / 5 min per IP+slug | Unlocks active writeup/Pro Lab full content (`Cache-Control: no-store`) |
| `GET /api/til` | Public | — | Returns TIL notes from `til_notes_public` (locked contents omitted) |
| `POST /api/til/[id]/unlock` | Passphrase (`bcrypt`) | 8 req / 5 min per IP+slug | Unlocks locked TIL note (`Cache-Control: no-store`) |
| `GET /api/certificates` | Public | — | Lists certifications ordered by `display_order` |
| `GET /api/tools` | Public | — | Lists tools ordered by `display_order` |

### Protected Admin & Sync Endpoints
All endpoints below enforce `requireAdmin(request)` (valid signed `HttpOnly` `admin_session` cookie + same-origin check on mutations, or `x-admin-key` header matching `ADMIN_PASSWORD_HASH`/`ADMIN_PASSWORD`):

| Method & Path | Description |
|---|---|
| `GET / POST / DELETE /api/admin/auth` | Session check, rate-limited login (5 req / 15 min per IP, sets cookie), and logout |
| `GET / POST /api/admin/writeups` | List full writeups (including locked fields) and create/upsert writeups |
| `PATCH / DELETE /api/admin/writeups/[id]` | Update writeup fields, toggle retirement/Pro Lab, update passphrase, or delete |
| `GET /api/admin/til` | List all TIL notes with full contents and admin vault metadata |
| `POST /api/til` & `PATCH / DELETE /api/til/[id]` | Create, update, lock/unlock, or delete TIL notes |
| `POST /api/certificates` & `PATCH / DELETE /api/certificates/[id]` | Create, update, or delete certifications (with URL scheme validation) |
| `POST /api/tools` & `PATCH / DELETE /api/tools/[id]` | Create, update, or delete security tools (with URL scheme validation) |
| `POST /api/admin/upload-image` | Authenticated media upload to `writeup-images` (folder allowlist, 10 MB limit, MIME + magic-byte check) |
| `GET /api/admin/notion/pages`, `POST .../refine`, `POST .../import` | Writeups Notion workspace discovery, Gemini AI refinement, and single-page import |
| `GET /api/admin/notion-notes/status`, `GET .../pages`, `POST .../refine`, `POST .../import` | Notes Notion workspace status, discovery, Gemini AI refinement, and import |
| `GET / POST /api/sync/notion` & `GET /api/sync/notion/status` | Full Notion writeups sync trigger and Notion workspace connection diagnostics |

---

## 8. Security Posture & Controls

1. **Authentication & Session Management (`src/lib/auth.ts`):**
   - Fail-closed if `ADMIN_PASSWORD` and `ADMIN_PASSWORD_HASH` are both unset (`503`).
   - Constant-time verification (`bcrypt.compare` or SHA-256 + `crypto.timingSafeEqual`).
   - Signed HMAC-SHA256 `admin_session` cookie (`HttpOnly`, `SameSite=Strict`, `Secure` in production, 12h TTL) + `Origin`/`Host` verification on mutating requests.
   - Zero secret persistence in `sessionStorage` or `localStorage`.
2. **XSS & Injection Mitigations:**
   - Mermaid diagrams compile with `securityLevel: 'strict'` from pinned `mermaid@10.9.1`, followed by DOM SVG sanitization removing `<script>`, `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, inline `on*` handlers, and `javascript:`/`data:`/`vbscript:` attributes.
   - External links, markdown images, tool repository links, and certificate previews pass through `sanitizeSafeUrl()` (`src/lib/url.ts`), permitting only relative `/` paths or `http:`/`https:` URLs.
   - Certificate PDF iframes use `sandbox="allow-same-origin"`.
3. **HTTP Security Headers (`vercel.json`):**
   - Enforces `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
   - Admin route `/ops-console-8f3c9a` returns `X-Robots-Tag: noindex, nofollow, noarchive` and `Cache-Control: no-store`.
4. **Cryptographic Randomness:**
   - Auto-generated vault passphrases use `crypto.randomBytes(12).toString('base64url')` (96 bits of CSPRNG entropy) server-side and `crypto.getRandomValues` in the admin UI.

---

## 9. Deployment & Operations Runbook

### Required Environment Variables (Vercel & `.env.local`)
| Variable | Required | Scope | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Client & Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Client & Server | Public anon key (restricted by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Yes** | **Server Only** | Required for admin CRUD, unlock routes, storage uploads, and sync |
| `ADMIN_PASSWORD` or `ADMIN_PASSWORD_HASH` | **Yes** | **Server Only** | Required for `/ops-console-8f3c9a` and admin APIs (`ADMIN_PASSWORD_HASH` recommended) |
| `ADMIN_SESSION_SECRET` | Recommended | **Server Only** | Random 32+ byte hex secret for signing session cookies |
| `NOTION_API_KEY` | Optional | Server Only | Notion integration token for Writeups workspace |
| `NOTION_NOTES_API_KEY` | Optional | Server Only | Dedicated Notion integration token for Field Notes workspace |
| `GEMINI_API_KEY` | Optional | Server Only | Google Gemini API key for AI writeup & note refinement |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Client & Server | Canonical production URL (`https://0xnullc0de.vercel.app`) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional | Client | Google Search Console verification token |

### Local Development & Verification Commands
```bash
# Install dependencies
npm install

# Run local development server
npm run dev

# Production build & TypeScript/ESLint validation
npx next build

# CLI Notion sync & AI refiner utilities
npm run sync:notion
npm run refine:writeup
```

### Ongoing Operational Maintenance
- **Accessing Admin:** Open `https://0xnullc0de.vercel.app/ops-console-8f3c9a` and authenticate with `ADMIN_PASSWORD`. Use **Lock Console** when finished to clear the `HttpOnly` session cookie.
- **Rotating Admin Password:** Update `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH`) and `ADMIN_SESSION_SECRET` in Vercel Environment Variables and trigger a redeployment; all previous session cookies are immediately invalidated.
- **Retiring a Writeup:** Edit the writeup in `/ops-console-8f3c9a` and mark it **Retired** (only for non-Pro-Lab machines)—`writeups_public` and `/api/writeups` immediately expose the full walkthrough without a passphrase.
- **SEO & Indexing:** After major content migrations, verify `https://0xnullc0de.vercel.app/sitemap.xml` in Google Search Console and keep the redirect active on `0xnullc0de.github.io` until Google completes domain authority transfer.
