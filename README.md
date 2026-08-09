# 📚 Study Space — Library & Study Space Management System

A full-stack MERN application built to digitize the day-to-day operations of a real study-space business in Bhabhua, Bihar — student admissions, seat/shift allocation, fee collection, renewals, and a student-facing study-productivity toolkit.

**🔗 Live:** [study-space-3cca.onrender.com](https://study-space-3cca.onrender.com/)
**👤 Author:** Harsh Kushwaha — [GitHub](https://github.com/harsh-pro-max) · [LinkedIn](https://www.linkedin.com/in/harshkushwah-mern)

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Redux Toolkit, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth | JWT + HTTP-only cookies, bcrypt |
| Validation | Zod (frontend + backend) |
| Media | Cloudinary (image uploads) |
| Email | Nodemailer |

---

## ✨ Features

### 🔑 Authentication
- Shared phone + password login for both Admin and Student roles
- JWT stored in HTTP-only cookies, role-based route protection on every backend endpoint
- Self-service password change for any logged-in user

### 🧑‍💼 Admin Module
- **Dashboard** — total/active students, today's revenue, all-time revenue, live seat occupancy, memberships expiring within 7 days
- **Student Admission** — seat + multi-shift selection with real-time double-booking prevention, multi-month fee calculation (1–12 months), auto-generated library card number and login password, optional email delivery of credentials
- **Students List** — search, status filter, sortable columns, colour-coded days-remaining indicator
- **Student Detail Page** — digital ID card, one-tap "Share via WhatsApp", full profile, password reset, complete payment history, cascading delete
- **Shift Management** — full CRUD on shift name/timing/price, activate/deactivate without losing history
- **Seat Management** — configurable total seat capacity (grows/shrinks safely), live colour-coded seat map (free / partially booked / fully booked / blocked), per-seat click-to-view info panel showing exactly which student holds which shift
- **Membership Renewal** — multi-month renewal that correctly extends from current expiry (no lost paid days) or from today if already expired
- **Homepage Content Management** — library name, tagline, about text, notices, features, contact info, and gallery — all editable with zero code changes, including direct image upload to Cloudinary (in addition to pasting a URL)
- **Settings** — Wi-Fi credentials, own password, and creation of additional staff/admin accounts
- **Leaderboard visibility toggle** — admin decides whether the public study leaderboard is shown at all

### 🎓 Student Module
- Digital library ID, live membership status, and Wi-Fi access (visible only while membership is active)
- **Study Timer** — start/stop session timer with a 4-hour safety auto-stop and automatic midnight rollover (a session spanning 12 AM is split correctly across both days without losing data)
- **Consistency Streak** — a 30-day GitHub-style activity strip that fills in automatically from real study activity, with a "Reset Challenge" option to start fresh
- **Calendar & Day-wise To-Do List** — full month view of study activity; clicking any day opens a to-do panel for that date
- **Study Statistics** — running totals for Today / This Week / This Month / All-time

### 🌐 Public Homepage
- Fully editable by the admin — no hardcoded content
- Full-width auto-sliding image gallery/carousel with clickable indicator dots
- Daily "Today's Top Studiers" and monthly "Student of the Month" leaderboard
- Context-aware header (shows "Go to Dashboard" instead of login buttons once logged in)
- Footer with author credit and GitHub/LinkedIn/email links

### 🔒 Security & Validation
- **Three-layer validation on the admission flow:**
  1. Frontend — Zod schema validates the form before it's ever submitted
  2. Backend middleware — the same rules are re-validated server-side (via Zod) before any database write, protecting against requests that bypass the UI entirely
  3. Database schema — Mongoose-level constraints (e.g. phone number format) as the final safeguard
- Passwords hashed with bcrypt; plaintext is never stored and is shown to the admin only once, at creation/reset time
- Seat/shift double-booking and seat-capacity-reduction rules are enforced server-side, not just in the UI

### ☁️ Image Uploads
- Cloudinary integration for direct image uploads (gallery photos) from the admin's device, using `multer` for in-memory file handling — no more manually hosting images elsewhere and pasting a URL

---

## 📁 Project Structure

```
StudySpace/
├── backend/
│   ├── src/
│   │   ├── config/          # DB and Cloudinary configuration
│   │   ├── controllers/     # Route logic (admin, student, auth, content, studylog, etc.)
│   │   ├── middleware/      # Auth, validation, upload, error handling
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # Express routers
│   │   ├── validators/      # Zod schemas for request validation
│   │   └── seed/            # Initial seat/shift seed script
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/      # Navbar, Footer, ProtectedRoute
    │   ├── pages/            # All route-level pages (admin + student + public)
    │   ├── store/            # Redux Toolkit auth slice
    │   └── utils/            # Axios instance
    └── package.json
```

---

## ⚙️ Setup

### Backend
```bash
cd backend
npm install
cp .env.example .env   # fill in MongoDB URI, JWT secret, Cloudinary keys, etc.
npm run seed            # creates initial seats, shifts, and one admin account
npm run dev
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Backend runs on `http://localhost:5000`, frontend on `http://localhost:5173`.

---

## 🚧 Known Limitations (Roadmap)
- Study timer currently trusts client-reported elapsed time — server-side session verification is planned
- Student admission is not yet wrapped in a single atomic database transaction
- No rate-limiting on the login endpoint yet
- All admin accounts currently share identical permissions (no super-admin vs. staff tiers)
- No automated test suite yet

---

## 🙏 Acknowledgements
Built under the guidance of **Mr. Ashutosh Kumar Singh** (H.O.D., BCA Department, S.V.P. College, Bhabhua).

MERN foundations from **Rohit Negi** and **Coder Army** (Nexus Batch), and **Shraddha Khapra** / **Apna College** (Delta Batch).

This project was built entirely with the assistance of AI (Claude), under the author's own direction and product decisions.
