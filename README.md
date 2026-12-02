# hirebinge

> *Hire the way you binge: one more, then one more.*

Next.js platform for **hirebinge** featuring the entry preference selector pop-up (**Candidate** / **Company**), **DejaVu Sans Condensed** brochure typography, MongoDB persistence via `.env` (with automatic Local Preview fallback when `MONGODB_URI` is empty), a credential-gated `/portal` for Companies (Paid Dashboard) and Applicants, and a protected `/admin` control center.

## Setup

1. **Configure `.env`** (see `.env.example`):

   ```env
   MONGODB_URI=
   MONGODB_DB=hirebinge

   ADMIN_EMAIL=admin@hirebinge.in
   ADMIN_PASSWORD=your-strong-admin-password
   ADMIN_SESSION_SECRET=your-long-random-hex-secret
   PORTAL_SESSION_SECRET=another-long-random-hex-secret
   ```

   *(Leave `MONGODB_URI` blank to run locally with `.hirebinge-local-db.json` seeded data.)*

2. **Run the development server**:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Routes & API Endpoints

- `/` — Home overview with **Select your role** pop-up and direct **Candidate Request** / **Company Request** CTAs
- `/individual` and `/apply` — Candidate application request form with **Pre-Save Draft** (`pre_saved`) & **Submit** (`pending`) (`POST /api/individual`)
- `/company` — Company talent queue & hiring request form (`POST /api/company`)
- `/portal` — **Credential Portal** for Companies (Paid Dashboard, Requirements, Shortlisted/Hired candidates) & Applicants (Saved / Pre-Saved application, Matches, Password change)
- `/admin` — **Admin Panel** secured by `.env` credentials:
  - **Analytics**: Pipeline overview and clickable company metrics
  - **Requests**: Candidate Requests & Company Requests with inline candidate tick checklists
  - **Companies**: Vertical company selector displaying per-company data, analytics, paid status, and requirements
  - **Credentials**: Separate salted `scrypt16k` encrypted credential issuing, reset, copy/email invites, suspend, and revoke (`/api/admin/credentials`)
