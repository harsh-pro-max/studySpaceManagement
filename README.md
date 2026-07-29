# Library Space Management System

Full-stack MERN project for managing a study-space library in Bhabhua, Bihar.
Handles student admission, seat + shift allocation, 30-day memberships, expiry alerts, digital ID, and Wi-Fi access.

## Structure
```
LibraryManagementSystem/
├── backend/     (Node + Express + MongoDB)
└── frontend/    (React + Vite + Redux Toolkit + Tailwind)
```

## Setup

### Backend
```
cd backend
npm install
cp .env.example .env   # fill in your MongoDB URI, JWT secret, etc.
npm run seed            # creates 100 seats, default shifts, and 1 admin account
npm run dev
```

### Frontend
```
cd frontend
npm install
cp .env.example .env
npm run dev
```

Backend runs on http://localhost:5000, frontend on http://localhost:5173.

## Core Business Logic (already implemented)
- **Admission** (`POST /api/admin/students/register`): picks a seat + 1-2 shifts, blocks double-booking of the same seat+shift, calculates fee = sum of shift prices, sets 30-day membership, auto-generates library card number + login password.
- **Expiry Alerts** (`GET /api/admin/memberships/expiring`): lists students expiring within 7 days.
- **Renewal** (`POST /api/admin/memberships/:id/renew`): extends from current expiry date (not from today).
- **Digital ID** (`GET /api/student/digital-id`): name, card no, seat no, shift(s), expiry.
- **Wi-Fi info** (`GET /api/student/wifi-info`): only returned if membership is currently active.

## Next Steps (as discussed)
- Seat layout visual grid (10x10) on admin dashboard — `getSeatLayout` API is ready, just needs a frontend grid component.
- Real shift picker UI (currently a comma-separated input in AddStudent.jsx — swap for checkboxes once you fetch `/admin/shifts`... add that route next if needed).
- Attendance check-in/check-out buttons on admin side (APIs ready).
- WhatsApp integration to auto-send credentials instead of manual copy.
