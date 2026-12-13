<p align="center">
  <img src="docs/readme/hero.svg" alt="Robin: service letters anyone can verify" width="100%">
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-0088eb?style=for-the-badge&labelColor=0f3d8a&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-0088eb?style=for-the-badge&labelColor=0f3d8a&logo=react&logoColor=white">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-0088eb?style=for-the-badge&labelColor=0f3d8a&logo=typescript&logoColor=white">
  <img alt="Cardano Preprod" src="https://img.shields.io/badge/Cardano-Preprod-38bdf8?style=for-the-badge&labelColor=0f3d8a&logo=cardano&logoColor=white">
  <img alt="Midnight Preprod" src="https://img.shields.io/badge/Midnight-Preprod-38bdf8?style=for-the-badge&labelColor=0f3d8a">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Auth%20%26%20DB-10b981?style=for-the-badge&labelColor=0f3d8a&logo=supabase&logoColor=white">
  <img alt="License Apache 2.0" src="https://img.shields.io/badge/License-Apache%202.0-10b981?style=for-the-badge&labelColor=0f3d8a">
</p>

<p align="center">
  <a href="https://robinai.tech"><img alt="Live site" src="https://img.shields.io/badge/Live-robinai.tech-0088eb?style=for-the-badge&labelColor=0f3d8a&logo=googlechrome&logoColor=white"></a>
  <a href="https://youtu.be/cDHeZKU1OaI"><img alt="Demo video" src="https://img.shields.io/badge/Demo-YouTube-ef4444?style=for-the-badge&labelColor=0f3d8a&logo=youtube&logoColor=white"></a>
  <a href="https://drive.google.com/drive/folders/1NW5AFN-EZ_QypZUBKD_n9pCcHGwWhiKx?usp=sharing"><img alt="Uncut footage" src="https://img.shields.io/badge/Uncut%20footage-Google%20Drive-10b981?style=for-the-badge&labelColor=0f3d8a&logo=googledrive&logoColor=white"></a>
  <a href="https://uim-system.netlify.app/"><img alt="UIM Portal" src="https://img.shields.io/badge/UIM%20Portal-for%20universities-10b981?style=for-the-badge&labelColor=0f3d8a&logo=netlify&logoColor=white"></a>
</p>

<p align="center">
  <b>Issue a letter once. Let anyone verify it in seconds. Let employees share only the facts that matter.</b>
</p>

Robin lets companies issue employment and service letters that anyone can check on the blockchain. It offers two ways to issue a letter:

- **Standard letters** lock the PDF's fingerprint on **Cardano**. Anyone can scan the QR code or upload the PDF to verify it.
- **Private letters** use **Midnight**. The employee keeps all the details and later proves a single fact (for example "worked here for at least 2 years") without showing the letter.

If a letter was edited, faked or revoked, Robin says so.

Universities are covered too. A separate **UIM Portal** plugs into Robin with an API key, so a university can check every internship letter its students submit without chasing companies by phone or email.

Built for **UniHack 2026** by Coin Ceylon.

---

## Watch and try

<p align="center">
  <a href="https://youtu.be/cDHeZKU1OaI">
    <img src="docs/readme/demo.svg" alt="Watch the Robin demonstration video on YouTube" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://youtu.be/cDHeZKU1OaI">
    <img src="https://img.youtube.com/vi/cDHeZKU1OaI/hqdefault.jpg" alt="Robin demo video thumbnail. Click to watch on YouTube." width="480">
  </a>
</p>

> [!NOTE]
> The demonstration video has a 4-minute limit, so **we sped it up** to show every feature of the project. If you want to follow along at normal speed, the **uncut demonstration footage** is in a separate Google Drive folder (link below).

| What | Link |
|---|---|
| Live website | <https://robinai.tech> |
| Backup deployment (use this if `robinai.tech` is down) | <https://robin-weld-nine.vercel.app/> |
| Demonstration video (4 min, sped up) | <https://youtu.be/cDHeZKU1OaI> |
| Uncut demonstration footage (normal speed) | [Google Drive folder](https://drive.google.com/drive/folders/1NW5AFN-EZ_QypZUBKD_n9pCcHGwWhiKx?usp=sharing) |
| UIM Portal for universities (live) | <https://uim-system.netlify.app/> |
| UIM Portal source code | <https://github.com/UTM-Devs/uim-system> |
| Robin source code (this repo) | <https://github.com/Areca-Fountain/robin> |

### A two-minute tour for judges

You do not need an account for any of this.

1. Open **`/verify`**, download the **sample service letter** shown on the page, then upload it. Robin re-reads Cardano and answers *valid*, *revoked* or *tampered*.
2. Open **`/verify-private`**, create a request for one fact (for example, minimum tenure), then use the **sample credential file** on the page to answer it as the employee. The verifier sees only the answer.
3. Open the **UIM Portal** to see how a university uses the same verification for internship letters (see [For universities](#for-universities-the-uim-portal)).

The sample files are marked for UniHack judges and are planned to be removed after the public release.

---

## Submission checklist

<p align="center">
  <img src="docs/readme/guidelines.svg" alt="Uses Cardano and Midnight, open source under Apache 2.0, documentation and a short demo video" width="100%">
</p>

| UniHack requirement | Where to find it |
|---|---|
| Uses Cardano, Midnight, or both in a meaningful way | **Both.** Cardano holds standard letters and revocation ([Aiken validator](./contracts/validators/letter_registry.ak)). Midnight holds private letters and zero-knowledge proofs ([Compact contract](./midnight/robin_private.compact)). See [On-chain design](#on-chain-design) |
| Open source under Apache 2.0 on a public GitHub repository | This repository, with the [LICENSE](./LICENSE) file. The [UIM Portal](https://github.com/UTM-Devs/uim-system) has its own public repository |
| Basic documentation | This README, the [API guide](./docs/API.md) and the live docs at `/developers` |
| Short video demo (2 to 4 minutes) | [YouTube, 4 minutes](https://youtu.be/cDHeZKU1OaI), plus [uncut footage](https://drive.google.com/drive/folders/1NW5AFN-EZ_QypZUBKD_n9pCcHGwWhiKx?usp=sharing) |
| Who the product is for | [Who it's for, and how it's sustained](#who-its-for-and-how-its-sustained) |
| How it could be sustained | Same section: free verification, paying registrars, and a developer API for institutions |
| Where blockchain or privacy adds value | Same section, under **Where blockchain adds value** |

---

## Contents

[Watch and try](#watch-and-try) ·
[Submission checklist](#submission-checklist) ·
[The problem](#the-problem) ·
[The solution](#the-solution) ·
[Portals](#portals) ·
[For universities](#for-universities-the-uim-portal) ·
[Architecture](#architecture) ·
[How it works](#how-it-works) ·
[On-chain design](#on-chain-design) ·
[Features](#features) ·
[Developer API](#developer-api) ·
[Getting started](#getting-started) ·
[Deploying](#deploying-to-vercel) ·
[Hosting and backup](#hosting-and-backup) ·
[Testing](#testing) ·
[Team](#team)

---

## The problem

Fake experience letters are cheap to make and hard to catch. Many Sri Lankans applying for jobs and visas abroad are asked for service letters, and employers, agencies and embassies have no fast way to tell a real letter from a forged one. Checking today means phoning or emailing the company and waiting days, if anyone answers at all.

A second problem sits on the other side: to prove employment, workers must hand over a full letter with their NIC, salary and dates, even when the verifier needs only one fact.

## The solution

| | Standard letter (Cardano) | Private letter (Midnight) |
|---|---|---|
| What the company publishes | A SHA-256 hash of the PDF | A commitment that hides all employee data |
| What the verifier sees | The letter itself, plus Valid / Revoked / Tampered | Only the answer to one question, plus the issuing company |
| How it is verified | Scan the QR code or upload the PDF | The verifier sends a request link; the employee proves from a private credential file |
| Best for | Letters meant to be shown in full | Proving employment, tenure or position without sharing personal data |

Anyone can verify. Robin checks the blockchain, not just its own database, so a forged or edited letter cannot pass.

---

## Portals

<p align="center">
  <img src="docs/readme/portals.svg" alt="Company, team, registrar and verifier entry points" width="100%">
</p>

| Who | Where | How they sign in |
|---|---|---|
| Company | `/login` | Username and password, or the registered Google account. New companies start at `/register-company` |
| Team member | `/team-login` | The Google account added in **Assign Team** |
| Registrar | `/registrar` | Username and password, or Google. New registrars start at `/become-registrar` |
| Verifier | `/verify`, `/verify-private` | No account |
| Robin admin | `/manage-applications` | An email listed in `ADMIN_EMAILS` |

One account has exactly one role: admin, company or registrar.

---

## For universities: the UIM Portal

Universities place students in internships, then receive a service letter when the internship ends. Checking each one by hand means writing to the company and waiting. We built a separate website, the **[University Internship Management (UIM) Portal](https://uim-system.netlify.app/)**, to remove that step. It is affiliated with Robin AI and its source is public at [UTM-Devs/uim-system](https://github.com/UTM-Devs/uim-system).

<p align="center">
  <img src="docs/readme/universities.svg" alt="University registers on Robin, creates an API key, connects it in the UIM Portal, and student intern letters are verified automatically" width="100%">
</p>

1. **Register the university on Robin** as a company (`/register-company`). Robin's team verifies it, like any other company.
2. **Create an API key** in **Dashboard > API Keys**.
3. **Connect the key in the UIM Portal.** The portal then manages the university's interns in one place.
4. **Students submit their service letter** after the internship. The portal checks it against Robin, which re-reads the blockchain, so staff see whether it is authentic without any manual checking.

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#e0f2fe","primaryBorderColor":"#0088eb","primaryTextColor":"#0f3d8a","lineColor":"#0088eb","actorBkg":"#e0f2fe","actorBorder":"#0f3d8a","signalColor":"#0f3d8a"}}}%%
sequenceDiagram
    autonumber
    actor U as University staff
    participant R as Robin
    participant P as UIM Portal
    actor S as Student
    participant C as Cardano
    U->>R: Register as a company, create an API key
    U->>P: Connect the API key
    S->>P: Submit internship service letter
    P->>R: Verify the letter (Robin API)
    R->>C: Check hash, issuer and revocation
    C-->>R: On-chain result
    R-->>P: valid, revoked or tampered, plus company status
    P-->>U: Authenticity shown next to the submission
```

<p align="center">
  <img src="docs/readme/ecosystem.svg" alt="Robin, the Robin API and the UIM Portal" width="100%">
</p>

The Robin website also carries a **For Universities** banner, between the Platform and About us sections, that links straight to the portal.

---

## Architecture

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#e0f2fe","primaryBorderColor":"#0088eb","primaryTextColor":"#0f3d8a","lineColor":"#0088eb","clusterBkg":"#f5f9ff","clusterBorder":"#0f3d8a"}}}%%
flowchart LR
    subgraph Browser["Browser (Next.js app)"]
        UI["Dashboards, verify and prove pages"]
        LACE["Lace wallet (Cardano)"]
        MW["Midnight wallet (1AM or Lace)"]
    end
    UI --> API["Next.js API routes"]
    API --> DB[("Supabase: auth, tables, private storage")]
    UI --> LACE --> ADA["Cardano Preprod via Blockfrost"]
    API --> ADA
    UI --> MW --> MN["Midnight Preprod: Robin contract"]
    UI --> PS["Proof server (Docker, port 6300)"]
    UI --> IDX["Midnight indexer"] --> MN
    EXT["Customer software"] -->|"API key"| API
```

---

## Who it's for, and how it's sustained

| User | What they get |
|------|---------------|
| **Companies** (HR teams) | Issue and revoke official letters, in bulk from Excel, with their own formats, team access and optional private letters |
| **Employees** | A letter employers abroad can trust instantly, and a way to prove facts without exposing personal data |
| **Verifiers** (recruiters, agencies, embassies) | Free, instant verification with no account needed |
| **Universities** | The [UIM Portal](#for-universities-the-uim-portal): manage interns and check every submitted service letter through Robin, using an API key |
| **Registrars** (HR consultancies, accountants, agents) | Register and manage many companies on their behalf |

**Sustainability.** Verification is free, so the network spreads. Registrars are the paying side: the Free plan allows up to 5 company submissions, and the Premium plan (planned at $10 per month) allows unlimited submissions. Companies on the Free plan can issue up to 5 letters in total (standard and private together); Premium is unlimited. Institutions such as universities connect through the Developer API, which is the natural place for paid API plans later (see the [Roadmap](#roadmap)). Robin's team verifies every company before it gets the "Verified" badge.

**Where blockchain adds value**

- **Nobody can quietly alter a letter**, including Robin.
- **Verification re-reads the chain, not just Robin's database.**
- **Revocation is public and cannot be hidden.** Only the issuing company's key can revoke, and the contracts enforce this.
- **Privacy by design.** PDFs are hashed in the browser. For private letters, names, NIC numbers and positions never reach Robin's servers.

---

## How it works

### Standard letters (Cardano)

<p align="center">
  <img src="docs/readme/standard-flow.svg" alt="Register, review, issue, verify, revoke" width="100%">
</p>

1. **A company registers.** It submits its business registration (BR/ROC) and connects its Lace wallet. A registrar can also submit a company on its behalf.
2. **Robin's team reviews** the documents and marks the company **Verified**, **Rejected** or **Under Review**.
3. **The company issues a letter.** It fills in a format, Robin generates the PDF with a QR code, the browser hashes it, and the company signs one Cardano transaction in Lace.
4. **Anyone verifies.** They open the QR link (`/verify/<letterId>`) or upload the PDF at `/verify`.
5. **The company can revoke** a letter at any time from the dashboard.

### Private letters (Midnight)

<p align="center">
  <img src="docs/readme/private-flow.svg" alt="Private letter flow: company issues, employee keeps the credential, verifier asks one question, employee proves it, verifier sees the answer" width="100%">
</p>

1. **The company creates an issuer key** in **Dashboard > Private Letters**. The secret key stays in the browser and a backup file is downloaded. Robin stores only its hash (the issuer ID) and marks the company `pending`.
2. **A Robin admin registers the company** at `/admin/midnight/issuers`. This calls `registerIssuer` on the Midnight contract and sets the company to `registered`.
3. **The company issues a private letter.** The browser builds a commitment from the employee's hashed details and a random salt, and `issueLetter` publishes only the commitment. The company downloads a **credential file** for the employee. Robin stores only the public record (ID, commitment, transaction, optional internal reference).
4. **A verifier asks for one fact** at `/verify-private`: verified employment, minimum tenure of N days, or a specific position. They send the generated link (`/prove/<id>`) to the employee.
5. **The employee proves it.** They open the link, load their credential file, and the proof is built in their browser. Only the answer is published.
6. **The verifier sees the result** read straight from the Midnight indexer: the proof, the issuing company and whether Robin verified it. The contract rejects the proof if the letter was revoked or the issuer is not registered.
7. **The company can revoke** a private letter from the Private Letters page.

<details>
<summary><b>See the verification as a sequence diagram</b></summary>

```mermaid
sequenceDiagram
    autonumber
    actor V as Verifier
    participant R as Robin app
    actor E as Employee
    participant M as Midnight contract
    V->>R: Ask for one fact (employment, tenure or position)
    R-->>V: One-time request link
    V->>E: Send the link
    E->>R: Open the link and load the request
    E->>E: Load credential file, build the proof in the browser
    E->>M: Publish the proof (only the answer)
    M->>M: Check letter exists, is not revoked, issuer is registered
    V->>M: Read the receipt through the indexer
    M-->>V: Proof valid and the issuing company
```

</details>

---

## On-chain design

### Cardano (standard letters)

Each letter is registered by sending **2 ADA** (returned to the issuer on revocation) to the Robin validator, with an inline datum:

```
LetterDatum { letter_hash: ByteArray (SHA-256), issuer: VerificationKeyHash }
```

- **UTxO unspent** means the letter is active. **UTxO spent** means it was revoked.
- Only a transaction signed by the `issuer` key can spend it. The Aiken validator in [`contracts/validators/letter_registry.ak`](./contracts/validators/letter_registry.ak) enforces this, with tests for the issuer, a stranger, an unsigned transaction and a missing datum.

The hash is also written to transaction metadata under label `7283`:

```json
{ "7283": { "hash": "<64-char sha256 hex>", "v": 1 } }
```

Bulk issuing writes many letters in one transaction:

```json
{ "7283": { "hashes": ["<hash>", "<hash>"], "v": 2 } }
```

### Midnight (private letters)

The Compact contract is [`midnight/robin_private.compact`](./midnight/robin_private.compact).

**Public ledger:** `admin` (hash of Robin's admin secret), `issuers` (registered companies, as hashes), `letters` (commitment to issuer), `revoked` (revoked commitments) and `receipts` (verifier nonce to what was proven, never the data).

**Private (only the employee's device sees it):** name, NIC, position, dates and the salt.

| Circuit | Who calls it | Purpose |
|---------|--------------|---------|
| `registerIssuer` / `removeIssuer` | Robin admin | Add or remove a company as an issuer |
| `issueLetter` | Company | Publish a commitment for a new letter |
| `revokeLetter` | Company | Mark a commitment revoked |
| `proveVerifiedEmployment` | Employee | Prove a valid, unrevoked letter from a registered issuer exists |
| `proveMinTenure` | Employee | Prove the letter covers at least N days |
| `provePosition` | Employee | Prove the position matches a value the verifier supplied |

Each verifier request carries a one-time nonce, so a request can be answered only once.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NotSetUp
    NotSetUp --> Pending: Company creates key and submits its hash
    Pending --> Registered: Admin calls registerIssuer
    Registered --> Removed: Admin calls removeIssuer
```

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Active: issueLetter
    Active --> Revoked: revokeLetter
```

### What the standard verifier checks

`POST /api/verify` runs these checks in order and returns the first failure:

| Step | Check | If it fails |
|------|-------|-------------|
| 1 | A letter record exists (by ID or hash) | `not_found` |
| 2 | An uploaded PDF's hash matches the issued letter | `tampered` |
| 3 | The Cardano transaction exists | `not_found` |
| 4 | The hash on-chain equals the stored hash | `tampered` |
| 5 | The transaction was paid by the wallet recorded when the letter was issued | `tampered` |
| 6 | The letter is locked at the Robin contract | `tampered` |
| 7 | The contract UTxO has not been spent (not revoked) | `revoked` |
| 8 | All checks passed | `valid` |

A `valid` result also shows whether Robin has **verified the issuing company**.

---

## Features

### Public
- Verify a standard letter by uploading a PDF or scanning its QR code
- **Private Verify** (`/verify-private`): request one fact from an employee and read the proof from Midnight, with no account needed
- Clear results with the issuing company's verification status
- A **For Universities** banner on the home page that leads to the UIM Portal

### Companies (dashboard)
- **Analytics**: employee history, standard letter overview, and a **Private letters (Midnight)** card with issued, active and revoked counts
- **Issue Service Letter**: single or bulk issue from an Excel template (ZIP of PDFs, one transaction)
- **Private Letters**: create and back up the issuer key, issue and revoke private letters, download employee credential files
- **Manage Formats**: letter templates with placeholders such as `{{employee_name}}`, `{{nic}}`, `{{position}}`, `{{start_date}}`
- **Revoke Service Letter**: revoke a standard letter by ID or verification link
- **Assign Team**: add team members by Gmail; they sign in at `/team-login` and can issue letters and manage formats, but cannot change account settings or manage the team
- **Account Verification**, **Subscription & Plan**, and **Account Settings** (primary account only)
- **Generate with Robin AI**: letters with a short AI-written sentence; bulk generation is Premium
- **API Keys**: keys, quick start, playground and usage for your own software

### Registrars
- Sign in with a username and password, or Google
- Submit companies with an authorization letter, the company's Gmail and its BR
- Profile verification with NIC (individuals) or BR (businesses)
- Free plan limit of 5 submissions; Premium for unlimited

### Robin admins
- Review company applications and registrar verification (`/manage-applications`)
- **Midnight issuers** (`/admin/midnight/issuers`): see every company that enrolled a private key and register each on the contract with one click
- Admin access is limited to emails listed in `ADMIN_EMAILS`
- Status changes are enforced on the server, so two admins cannot overwrite each other

---

## Developer API

Companies can connect their own HR system or scripts with an API key from **Dashboard > API Keys**. Keys go in `Authorization: Bearer rbn_...`.

| Endpoint (under `/api/v1`) | Purpose |
|---|---|
| `GET /me` | Check that a key works |
| `GET /formats` | List letter formats and letterheads |
| `GET /letters`, `GET /letters/{id}` | Read issued letters |
| `POST /verify` | Verify a letter |
| `POST /letters`, then `POST /letters/{id}/confirm` | Prepare an issue, then confirm after signing |
| `POST /letters/{id}/revoke`, then `.../revoke/confirm` | Prepare a revocation, then confirm after signing |

Robin never holds the company's wallet key, so issuing and revoking are **prepare → sign and submit on your server → confirm**. The default limit is 60 calls per minute per key.

Full guide: [`docs/API.md`](./docs/API.md) · Live docs: `/developers` · OpenAPI: `/api/v1/openapi.json` · Example client: [`examples/robin-client.mjs`](./examples/robin-client.mjs)

---

## Document privacy

Business registration (BR/ROC), NIC and authorization documents are personal and business data, so they are never public.

- All documents live in one **private** Supabase bucket. There are no public links.
- Uploads go through `POST /api/documents/upload`. It limits files to 4 MB, accepts only PDF, PNG and JPG, and checks the file's real contents rather than its name. Anonymous uploads are rate limited.
- Admins see documents through **signed links** that expire after 1 hour. A registrar can only open their own documents, through links that expire after 2 minutes (`POST /api/documents/sign`).
- The database stores a storage path, not a URL.

For private letters, Robin's database stores no personal data: only the issuer hash, and for each letter an ID, a commitment, a transaction reference and an optional short internal note.

---

## Tech stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui |
| Database, auth, storage | Supabase (Google and password sign-in) |
| Standard letters | Cardano (Preprod), Aiken (Plutus v3), Lace (CIP-30), MeshJS, Blockfrost |
| Private letters | Midnight (Preprod), Compact, Midnight.js SDK, a Midnight wallet (1AM or Lace), a local proof server (Docker) |
| PDFs and QR codes | pdf-lib, qrcode |
| Bulk import | xlsx, jszip |
| Payments (sandbox) | PayHere |
| AI | Gemini or OpenRouter |

---

## Getting started

### Prerequisites

- Node.js 20 or newer
- A [Supabase](https://supabase.com) project with the Google auth provider enabled
- A [Blockfrost](https://blockfrost.io) project on the **Preprod** network (Cardano)
- The [Lace](https://www.lace.io) wallet on Preprod with test ADA, for standard letters
- [Aiken](https://aiken-lang.org) v1.1.24 (only if you change the Cardano contract)

For private letters you also need:

- A **Midnight Preprod** wallet with test funds for fees (DUST). The app works with any wallet on `window.midnight`; 1AM and Lace are tested. If Lace's websocket fails, use 1AM.
- **Docker**, to run the Midnight proof server
- The **Compact compiler** (only if you change the Midnight contract)
- A Midnight Preprod Blockfrost project ID

### Install and run

```bash
git clone https://github.com/Areca-Fountain/robin.git
cd robin
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev
```

Open <http://localhost:3000>.

### Environment variables

| Variable | Scope | Description |
|----------|-------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key (browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Supabase service-role key |
| `BLOCKFROST_KEY` | **Server only** | Cardano Preprod key for server-side chain reads |
| `BLOCKFROST_URL` | Server only | Optional. Defaults to `https://cardano-preprod.blockfrost.io/api/v0` |
| `ADMIN_EMAILS` | **Server only** | Comma-separated emails of Robin admins |
| `NEXT_PUBLIC_APP_URL` | Public | The site's URL (`http://localhost:3000` locally) |
| `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_MODE` | Server only | PayHere payments; keep `PAYHERE_MODE=sandbox` while testing |
| `AI_PROVIDER` | Server only | `gemini` or `openrouter`. Set it once, then add the matching key below |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Server only | Used when `AI_PROVIDER=gemini` |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Server only | Used when `AI_PROVIDER=openrouter` |
| `ROBIN_API_RATE_LIMIT_PER_MIN` | Server only | API calls per minute per key. Defaults to 60 |
| `NEXT_PUBLIC_MIDNIGHT_ENABLED` | Public | `true` to turn the private-letters feature on |
| `NEXT_PUBLIC_MIDNIGHT_NETWORK_ID` | Public | `preprod` |
| `MIDNIGHT_BLOCKFROST_KEY` | **Server only** | Midnight Preprod project ID (used by the server-side indexer proxy and the deploy script) |
| `NEXT_PUBLIC_MIDNIGHT_PROVER_URI` | Public | Proof server URL, `http://localhost:6300` locally |
| `NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS` | Public | The deployed contract address, on one line with no spaces or quotes |

Optional overrides: `NEXT_PUBLIC_MIDNIGHT_INDEXER_URI`, `NEXT_PUBLIC_MIDNIGHT_INDEXER_WS_URI` and `NEXT_PUBLIC_MIDNIGHT_NODE_URI`.

Never commit `.env.local`, and never expose the service-role key to client code. Variables that start with `NEXT_PUBLIC_` are visible in the browser, and changing them needs a rebuild.

### Supabase setup

- **Tables:** `company_applications`, `company_members`, `registrar_profiles`, `letters`, `letter_formats`
- **Storage bucket:** one **private** bucket, `company-documents` (4 MB limit; PDF, PNG and JPG only)
- **Auth:** Google provider enabled; add your `/login`, `/team-login` and `/registrar` URLs to the allowed redirect URLs
- **SQL files:** run the files in [`supabase/`](./supabase) in order, in the Supabase SQL editor:

| File | Adds |
|---|---|
| `001_mn_tables.sql` | Private-letter tables |
| `002_mn_letters_note.sql` | Internal reference on private letters |
| `003_api_keys.sql` | API keys (only hashes are stored) |
| `004_letter_drafts.sql` | Letters prepared through the API, awaiting signature |
| `005_api_request_logs.sql` | API usage and rate limiting |
| `006_username_password_auth.sql` | Usernames for companies and registrars |

The `letters` table needs at least: `id` (uuid), `company_id`, `company_name`, `employee_name`, `position`, `issued_at`, `letter_hash`, `tx_hash`, `issuer_address`, `revoked`.

### Cardano smart contract

The compiled contract (`contracts/plutus.json`) is committed, so you only need Aiken if you change the validator.

```bash
cd contracts
aiken check    # run the validator tests
aiken build    # regenerates plutus.json
```

### Midnight setup (private letters)

**1. Compile the contract** (skip if you already have the compiled files):

```bash
cd midnight
npm run compile
```

This writes `midnight/managed/robin_private`. Copy that folder to `public/midnight/managed/` so the browser can load the ZK keys. Both folders are ignored by Git today, so a deployment must include them (commit them, or compile during the build).

**2. Start the proof server** and keep it running:

```bash
docker run -p 6300:6300 midnightntwrk/proof-server:latest -- midnight-proof-server -v
```

Use the image tag recommended in the Midnight docs for your SDK version.

**3. Deploy the contract once** from the admin deploy page (`/admin/midnight`), signed in as an admin with a Midnight wallet on Preprod. The page shows a **Download admin secret** button. Save `robin-midnight-admin-secret.json`: it is the only thing that can register issuers, and it is stored nowhere else. Put the printed contract address in `NEXT_PUBLIC_MIDNIGHT_CONTRACT_ADDRESS`.

**4. Rules to remember**

> [!IMPORTANT]
> Keys and credential files are secrets. Never commit them, and keep the admin secret file somewhere safe: it cannot be recovered.

- The address belongs to one compiled contract. If you change `robin_private.compact`, you must recompile, redeploy, update the address, and copy the new `managed` folder to `public/midnight/managed/`.
- Use the same wallet and the same browser for a full test cycle. The browser stores private state per wallet and per domain.
- Keys and credential files are secrets. Never commit them: `robin-*secret*.json`, `robin-*issuer*.json` and `robin-credential-*.json` belong in `.gitignore`.

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (also type-checks) |
| `npm start` | Run the production build |
| `npm run lint` | Lint with ESLint |

---

## Deploying to Vercel

1. Run `npm run build` locally and make sure it finishes.
2. Import the repository into Vercel.
3. Add the environment variables above, with `NEXT_PUBLIC_APP_URL` set to your live address.
4. Add your live `/login`, `/team-login` and `/registrar` URLs to Supabase's redirect URLs.
5. For private letters, include `public/midnight/managed/` in the deployment and set a reachable proof server (see [Known issues and limits](#known-issues-and-limits)).

---

## Hosting and backup

| Role | Address | Notes |
|---|---|---|
| Main website | <https://robinai.tech> | The address to share and to use for the demo |
| Backup deployment | <https://robin-weld-nine.vercel.app/> | A second deployment of the same Robin app, kept in case `robinai.tech` fails, for example if the hosting credits run out |
| UIM Portal | <https://uim-system.netlify.app/> | Separate site and repository for universities |

If the main site is unreachable, switch to the backup address. Nothing else changes for a verifier: the same `/verify` and `/verify-private` pages work there.

---

## Testing

- `cd contracts && aiken check` runs the Cardano validator tests.
- [`scripts/api-smoke-test.mjs`](./scripts/api-smoke-test.mjs) checks the API without a blockchain.

A quick smoke test of the full cycle:

1. Company: **Private Letters > Create issuer key > Submit to Robin**
2. Admin: `/admin/midnight/issuers` > load the admin secret > **Register on Midnight**
3. Company: issue a private letter and download the credential file
4. Verifier: `/verify-private` > create a request and copy the link
5. Employee: open the link > load the credential > **Prove and publish**
6. Verifier: the page shows **Proof valid** and the issuing company
7. Company: revoke the letter, create a new request, and confirm the proof is now refused

---

## Project structure

```
app/
  page.tsx                  Landing page
  login/                    Company login
  team-login/               Team member login
  become-registrar/         Registrar sign-up
  developers/               Public API docs
  about/                    Team page
  verify/                   Public verification (upload + QR landing)
  verify-private/           Verifier page for private letters
  prove/[id]/               Employee page: prove a claim from a credential file
  register-company/         Company registration with Lace wallet
  registrar/                Registrar portal
  manage-applications/      Admin portal
  admin/midnight/           Contract deploy page; issuers/ registers companies
  dashboard/                Company dashboard
    issue/  formats/  revoke/  team/  settings/  verification/
    subscription/  ai/  private/ (private letters)  api/ (API keys)
  api/                      Server routes
    verify/  issue/  formats/  team/  letters/utxo/
    company/wallet/  documents/(upload, sign)  dashboard/me/  auth/  admin/
    midnight/  issuers  issuers-info  letters  verify-requests
    payhere/  ai/
    v1/                     Customer API
robin-api/                  API handlers, spec, keys, logging and console UI
examples/  scripts/         API clients and smoke test
components/
  auth/                     Role gate, account hook, login brand panel, registrar login
  dashboard/                Bulk issue, wallet setup, company provider,
                            PrivateLettersCard (analytics, issue, settings, revoke)
  layout/                   Navbar and footer
  home/university/          "For Universities" banner on the home page (links to the UIM Portal)
  providers/                MeshJS wallet provider
  ui/                       shadcn/ui components
  VerifyResult.tsx          Result card
lib/
  letter-tx.ts  letter-pdf.ts  letter-format.ts  hash.ts  contract.ts
  cardano.ts  letter-chain.ts  auth-server.ts  wallet-key.ts
  supabase.ts  supabase-admin.ts  documents-server.ts  documents-client.ts
  wallet-status.ts
  midnight/
    config.ts               Network URIs and the contract address
    lace-connector.ts       Finds and connects the Midnight wallet
    providers.ts            Builds the SDK providers and submits transactions
    contract-api.ts         registerIssuer, issueLetter, revokeLetter, prove calls
    credential.ts           Hashing, commitments and the credential file format
    company-issuer.ts       Creating and storing the company issuer key
    chain-read.ts           Reads proofs from the indexer (verifier side)
contracts/
  validators/letter_registry.ak   Cardano registry and revocation
  plutus.json                     Compiled Cardano contract
midnight/
  robin_private.compact     Midnight contract
  witnesses.ts              Private inputs for the circuits
  managed/                  Compiled output (generated)
supabase/
  001 to 006 SQL files      Run in order
docs/
  API.md                    API guide
  readme/                   Animated README artwork
```

---

## Known issues and limits

- Everything runs on the **Cardano Preprod** and **Midnight Preprod** testnets. No real funds are involved.
- **Linkability (Midnight MVP).** A proof publishes the letter's commitment (never its content), so someone could link that proof to the issuing transaction. A Merkle-tree version would remove this link and is planned as an upgrade.
- **The proof server sees private inputs** while it builds a proof, including secrets. Run it locally for real use.

> [!WARNING]
> A shared, Robin-hosted proof server lets its operator see that data. That is acceptable only for a demo.

- **Browser storage is per wallet and per domain.** The company issuer key created on one domain does not exist on another; import the backup file instead. Losing the backup means the company can no longer issue or revoke private letters.
- Each verifier link works once, because the contract rejects a second answer to the same nonce.
- Some registrar and company-registration writes (profile, plan, application status) still go from the browser straight to Supabase, so they depend on your Row Level Security rules. Moving them to server routes is planned.
- Premium is a plan switch only in the app. PayHere runs in sandbox mode.
- Anonymous upload rate limiting is in memory, so it resets on serverless hosting.
- The older `company-docs` bucket is only read for legacy rows. Keep it private too.

---

## Roadmap

- Merkle-tree credentials on Midnight, to remove the proof-to-issuance link
- Wallet-side proving, so no proof server needs to see private data
- Real payment handling for the Registrar Premium plan
- API plans designed for universities, agencies and embassies
- Deeper UIM Portal features for universities, built on the same Robin API
- Mainnet deployment after audit

---

## Team

Built for **UniHack 2026**.

| Member | GitHub |
|---|---|
| Nethsara Gunathilaka | [`nethsarag`](https://github.com/nethsarag) |
| Indunil Kavishka | [`indunil-kavishka`](https://github.com/indunil-kavishka) |
| Thaksala Madhuwantha | [`ThaksalaMadhuwantha`](https://github.com/ThaksalaMadhuwantha) |

### Repositories

| Project | Repository |
|---|---|
| Robin (this repo) | <https://github.com/Areca-Fountain/robin> |
| UIM Portal | <https://github.com/UTM-Devs/uim-system> |

---

## License

Apache License 2.0. See [LICENSE](./LICENSE). Built for UniHack 2026, organised by Coin Ceylon.

<p align="center">
  <img src="docs/readme/footer.svg" alt="Robin. Leave with impact." width="100%">
</p>
