# hirebinge

> *Hire the way you binge: one more, then one more.*

Next.js website for **hirebinge** featuring the entry preference selector pop-up (**Individual**, **College**, **Company**), the exact **DejaVu Sans Condensed** typography from the brochures, MongoDB persistence configured via `.env`, a protected `/admin` control center, and a credential-gated `/portal` for Companies (Paid Dashboard) and Applicants.

## Setup

1. **Configure `.env`**:

   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/hirebinge?retryWrites=true&w=majority
   MONGODB_DB=hirebinge

   ADMIN_EMAIL=admin@hirebinge.in
   ADMIN_PASSWORD=your-strong-admin-password
   ADMIN_SESSION_SECRET=your-long-random-hex-secret
   PORTAL_SESSION_SECRET=another-long-random-hex-secret
   ```

2. **Run the development server**:

   ```bash
   export PATH="$HOME/.local/node/bin:$PATH"
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Routes & API Endpoints

- `/` — Home overview with minimal **Select your role** pop-up (**Individual**, **College**, **Company**)
- `/individual` and `/apply` — Talent application form with **Pre-Save Draft** (`pre_saved`) & **Submit** (`pending`) (`POST /api/individual` → `individual_applications`)
- `/college` — College tech club partnership portal & request form (`POST /api/college` → `college_partnerships`)
- `/company` — Company hiring queue & role intake form (`POST /api/company` → `company_requests` + `companies`)
- `/portal` — **Credential Portal** for Companies (Paid Dashboard: Paid status, Requirements, Applications, Vetted Pool, Hired) & Candidates (Pre-Saved / Applied profile, Matches, Credential password)
- `/admin` — **Admin Panel** secured by `.env` credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`):
  - Manage Apply data (`pre_saved`, `pending`, `vetted`, `saved_pool`, `shortlisted`, `hired`, `archived`)
  - Manage Companies (Company A, B, C...), Paid plans, and Requirements (`/api/admin/companies`, `/api/admin/requirements`)
  - Issue, copy, email (`mailto:`), reset, suspend, and revoke Portal Credentials (`/api/admin/credentials`)
  - Assign & track Candidate ↔ Company Requirement matches & Hires (`/api/admin/matches`)
