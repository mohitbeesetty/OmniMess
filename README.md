# 🍽️ OmniMess — Smart Hostel Network

> A full-stack web application that manages hostel mess bookings, rebates, guest meals, fraud detection, and financial transfers across 5 hostels — where **the money follows the student**.

---

## 📁 Folder Structure

```
omnimess/
├── backend/
│   ├── config/
│   │   └── db.js                   # MySQL connection pool
│   ├── controllers/
│   │   ├── authController.js       # Register, Login, GetMe
│   │   ├── bookingController.js    # Core business logic (book, scan QR, crowd meter)
│   │   ├── managerController.js    # Prep reports, fraud alerts, hostel bookings
│   │   ├── adminController.js      # Users, hostels, transactions, reports
│   │   ├── walletController.js     # Balance + transaction history
│   │   └── qrController.js        # QR code generation
│   ├── middleware/
│   │   └── auth.js                 # JWT protect + role-based restrictTo
│   ├── routes/
│   │   ├── auth.js
│   │   ├── bookings.js
│   │   ├── manager.js
│   │   ├── admin.js
│   │   └── wallet.js
│   ├── utils/
│   │   └── cronJobs.js             # Auto prep-report at 10:01 PM daily
│   ├── .env
│   ├── package.json
│   └── server.js                   # Express app entry point
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── components/
│       │   └── Sidebar.js          # Navigation sidebar
│       ├── context/
│       │   └── AuthContext.js      # Global auth state (React Context)
│       ├── pages/
│       │   ├── LoginPage.js
│       │   ├── RegisterPage.js
│       │   ├── StudentDashboard.js # Bookings, stats, rebate history
│       │   ├── BookingPage.js      # Book meal + live crowd meter
│       │   ├── MyQRPage.js         # Student's personal QR code
│       │   ├── WalletPage.js       # Balance + transaction history
│       │   ├── ManagerDashboard.js # Prep report, fraud alerts, headcount
│       │   ├── ScannerPage.js      # QR gate scanner for managers
│       │   └── AdminDashboard.js   # Full admin panel
│       ├── utils/
│       │   └── api.js              # Axios instance with JWT interceptor
│       ├── App.js                  # Router + Protected routes
│       ├── index.js
│       └── index.css               # Global styles
│
└── database/
    └── schema.sql                  # Full MySQL schema + seed data
```

---

## ⚙️ Tech Stack

| Layer     | Technology                         |
|-----------|------------------------------------|
| Frontend  | React 18, React Router v6, Axios, Recharts, react-hot-toast |
| Backend   | Node.js, Express.js                |
| Database  | **MySQL** (SQL — as required)      |
| Auth      | JWT (jsonwebtoken) + bcrypt        |
| QR Codes  | `qrcode` npm package               |
| Cron Jobs | `node-cron` (auto 10 PM reports)   |

---

## 🛠️ Prerequisites

Make sure the following are installed on your machine:

- **Node.js** v18 or higher → https://nodejs.org
- **npm** v9 or higher (comes with Node.js)
- **MySQL** v8.0 or higher → https://dev.mysql.com/downloads/

Verify installations:
```bash
node --version
npm --version
mysql --version
```

---

## 🚀 Setup & Installation

### Step 1 — Clone / Download the Project

Place the `omnimess/` folder wherever you like on your machine.

---

### Step 2 — Set Up the MySQL Database

Open your MySQL client (MySQL Workbench, DBeaver, or terminal):

```bash
mysql -u root -p
```

Then run the schema file:

```sql
SOURCE /path/to/omnimess/database/schema.sql;
```

Or from the terminal directly:

```bash
mysql -u root -p < omnimess/database/schema.sql
```

This will:
- Create the `omnimess` database
- Create all 9 tables (hostels, users, meal_days, meal_bookings, transactions, hostel_transfers, hostel_financials, prep_reports, fines)
- Insert 5 default hostels (A through E)
- Insert a default admin user

---

### Step 3 — Configure Backend Environment

Edit `backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_actual_mysql_password   ← CHANGE THIS
DB_NAME=omnimess
JWT_SECRET=omnimess_super_secret_jwt_key_2024
JWT_EXPIRES_IN=7d
NODE_ENV=development
FINE_AMOUNT=150
```

---

### Step 4 — Install Backend Dependencies

```bash
cd omnimess/backend
npm install
```

Packages installed:
- `express` — web framework
- `mysql2` — MySQL driver with Promise support
- `bcrypt` — password hashing
- `jsonwebtoken` — JWT auth
- `cors` — cross-origin requests
- `dotenv` — environment variables
- `node-cron` — scheduled jobs
- `qrcode` — QR image generation
- `uuid` — unique QR token generation
- `nodemon` — auto-restart on file change (dev)

---

### Step 5 — Start the Backend

```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

You should see:
```
✅  MySQL connected successfully
🚀  OmniMess API running on http://localhost:5000
🕙  Cron job scheduled: prep reports at 10:01 PM IST daily
```

---

### Step 6 — Install Frontend Dependencies

Open a **new terminal**:

```bash
cd omnimess/frontend
npm install
```

Packages installed:
- `react`, `react-dom`, `react-scripts`
- `react-router-dom` — client-side routing
- `axios` — HTTP client
- `react-hot-toast` — toast notifications
- `recharts` — charts (for future analytics)

---

### Step 7 — Start the Frontend

```bash
npm start
```

The app opens at **http://localhost:3000**

The `"proxy": "http://localhost:5000"` in `frontend/package.json` forwards all `/api` calls to the backend automatically — no CORS issues.

---

## 🔑 Default Login Credentials

| Role    | Email                  | Password   |
|---------|------------------------|------------|
| Admin   | admin@omnimess.com     | Admin@123  |

> Use the Admin panel to create Manager and Student accounts, or students can self-register at `/register`.

---

## 📖 How to Use the System

### For Students
1. Register at `/register` → select your home hostel
2. Admin tops up your wallet balance
3. Before **10:00 PM each night**, visit `/book` to set tomorrow's meal:
   - **Home** — default, costs ₹150
   - **Absent** — costs ₹54, get ₹96 rebate
   - **Guest** — costs ₹200 (₹150 base + ₹50 fee), pick any hostel with slots
4. At the mess door, show your QR from `/my-qr`
5. View wallet balance and rebates at `/wallet`

### For Managers
1. Log in → Manager Dashboard at `/manager`
2. View the **Prep Report** (auto-generated at 10:01 PM or manually triggered by admin):
   - Exact headcount: `Total Residents − Absent + Guests = Cook For`
3. Open `/scanner` and scan student QR codes at the gate:
   - 🟢 Green = Entry allowed
   - 🔴 Red = Denied (wrong hostel, fraud, or not booked)
   - Fraud is automatically detected and fined when an "absent" student tries to enter

### For Admins
1. Full panel at `/admin` with 5 tabs:
   - **Overview** — system stats and hostel financials
   - **Users** — create students/managers, top up wallets
   - **Hostels** — view capacity and financial performance
   - **Transactions** — full ledger of all ₹ movements
   - **Tools** — manually trigger prep report generation

---

## 💰 Business Rules Implemented

| Rule | Details |
|------|---------|
| Default charge | ₹150/day if no action taken |
| Admin fee | ₹54 (always charged — covers cooks, electricity) |
| Variable cost | ₹96 (food cost — refunded if absent declared) |
| Convenience fee | ₹50 extra for guest booking |
| Guest limit | 30% of hostel capacity |
| Booking deadline | 10:00 PM night before |
| Fraud detection | Absent + gate scan → rebate reversed + ₹150 fine |
| Money transfer | Home hostel sends ₹150 to guest hostel on swap |
| Guest hostel reward | Receives ₹200 total (₹150 base + ₹50 fee) |

---

## 🗄️ Database Tables

| Table | Purpose |
|-------|---------|
| `hostels` | 5 hostels with capacity and auto-calculated guest_limit |
| `users` | Students, managers, admins with wallet balance and QR token |
| `meal_days` | One row per calendar day; locked after 10 PM |
| `meal_bookings` | One booking per student per day; core transaction table |
| `transactions` | Full financial ledger (charges, refunds, topups, fines) |
| `hostel_transfers` | Inter-hostel money movements |
| `hostel_financials` | Running balance per hostel |
| `prep_reports` | Generated cook-for headcount per hostel per night |
| `fines` | Fraud fines levied on students |

---

## 🔌 API Endpoints Reference

### Auth
```
POST   /api/auth/register       Public — student self-registration
POST   /api/auth/login          Public — returns JWT
GET    /api/auth/me             Protected — current user info
```

### Bookings
```
GET    /api/bookings/crowd-meter    Public — hostel slot availability
POST   /api/bookings                Student — create booking
GET    /api/bookings/my             Student — own booking history
GET    /api/bookings/:id            Protected — single booking
POST   /api/bookings/scan           Manager/Admin — QR gate scan
```

### Wallet & QR
```
GET    /api/wallet/balance          Protected — current balance
GET    /api/wallet/transactions     Protected — transaction history
GET    /api/wallet/qr               Protected — QR code image (base64)
```

### Manager
```
GET    /api/manager/prep-report     Manager — cooking headcount
GET    /api/manager/bookings        Manager — hostel's daily bookings
GET    /api/manager/fraud-alerts    Manager — fraud list
GET    /api/manager/financials      Manager — hostel revenue/balance
```

### Admin
```
GET    /api/admin/dashboard             Admin — system overview
POST   /api/admin/users                 Admin — create user
GET    /api/admin/users                 Admin — list users (filter by role/hostel)
PATCH  /api/admin/users/:id/topup       Admin — add wallet funds
GET    /api/admin/hostels               Admin — hostel list
POST   /api/admin/hostels               Admin — create hostel
GET    /api/admin/transactions          Admin — full transaction ledger
POST   /api/admin/generate-prep-reports Admin — manual report trigger
```

---

## 🕙 Cron Job

The cron job in `backend/utils/cronJobs.js` runs every day at **10:01 PM IST** and:
1. Locks the next day's `meal_day` (no more bookings accepted)
2. Calculates and stores `prep_reports` for every hostel

This means by 10:02 PM, every manager has an accurate headcount on their dashboard.

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| `MySQL connection failed` | Check DB_PASSWORD in `.env`; ensure MySQL service is running |
| `Port 5000 already in use` | Change `PORT` in `.env` or kill the process on 5000 |
| `CORS error` | Ensure backend runs on port 5000 and `"proxy"` is in frontend's `package.json` |
| `Cannot find module` | Run `npm install` inside both `/backend` and `/frontend` |
| QR not rendering | Ensure `qrcode` package is installed in backend |
| Booking deadline error | The system uses server time; ensure your server clock is correct |

---

## 📦 Production Build

To create an optimised frontend build:

```bash
cd omnimess/frontend
npm run build
```

Then serve the `build/` folder with any static file server, or configure Express to serve it:

```js
// In server.js (add this before routes)
app.use(express.static(path.join(__dirname, '../frontend/build')));
```

---

## 🧑‍💻 Author Notes

- All money transfers happen inside **SQL transactions** with `BEGIN / COMMIT / ROLLBACK` to ensure no partial updates.
- The `meal_bookings` table has a `UNIQUE KEY (meal_day_id, student_id)` constraint — one booking per student per day is enforced at the database level.
- QR tokens are UUID-based (32 hex chars), stored in the `users` table, and never expire (but can be regenerated by admin).
- The 30% guest cap is enforced in real-time via a SQL COUNT query before any booking is accepted.