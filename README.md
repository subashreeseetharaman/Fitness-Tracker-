# 🏋️ FitTrack — Personal Fitness Tracker

Full-stack MERN application for logging workouts, tracking progress, setting goals, and visualizing fitness trends.

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React (Vite), React Router, Recharts, React Toastify |
| Backend | Node.js, Express |
| Database | MongoDB (Mongoose) |
| Auth | JWT + bcryptjs |

---

## Project Structure

```
fitness-tracker/
├── backend/
│   ├── models/         User, Workout, Goal, BodyMetric
│   ├── routes/         auth, workouts, goals, metrics
│   ├── middleware/     JWT auth protect
│   ├── server.js
│   ├── package.json
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── pages/      Dashboard, Workouts, Goals, Metrics, Login, Register
    │   ├── components/ Layout, WorkoutModal
    │   ├── context/    AuthContext
    │   └── utils/      api.js (Axios instance)
    ├── index.html
    └── package.json
```

---

## Local Setup

### 1. MongoDB
Make sure MongoDB is running locally:
```bash
mongod
# or use MongoDB Atlas (free tier) and update MONGO_URI
```

### 2. Backend
```bash
cd backend
npm install

# Create .env file
cp .env.example .env
# Edit .env and set JWT_SECRET to any random string

npm run dev
# Server starts on http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
# App starts on http://localhost:5173
```

Open http://localhost:5173 — Vite proxies `/api` to the backend automatically.

---

## Features

### ✅ Core (MVP)
- **Auth** — Register, login, JWT-protected routes, per-user data isolation
- **Workout CRUD** — Log exercise name, category, duration, calories, sets/reps, weight, date, notes
- **Search & Filter** — By exercise name, category, date preset (today/week/month/all)
- **Sort** — By date, calories burned, or duration
- **Pagination** — 10 per page
- **Export CSV** — Download your full workout history

### 📊 Dashboard
- KPI cards: Total workouts, total calories, current streak, this week count
- Pie chart: Workouts by category
- Bar chart: Workouts per day of week
- Line chart: Calories burned over last 7/14/30 days

### 🎯 Goals
- Set weekly goal (workouts / calories / minutes)
- Progress bar with live tracking
- Achievement badge when goal is met

### ⚖️ Body Metrics
- Log weight + body fat % over time
- Weight trend line chart
- Change tracking vs previous entry

---

## API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Current user (JWT required) |

### Workouts
| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/workouts | List (search/filter/sort/paginate) |
| POST | /api/workouts | Create |
| GET | /api/workouts/:id | Get one |
| PUT | /api/workouts/:id | Update |
| DELETE | /api/workouts/:id | Delete |
| GET | /api/workouts/stats/overview | Dashboard aggregates |
| GET | /api/workouts/export/csv | CSV export |

### Goals
| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/goals | Get goal + this week's progress |
| POST | /api/goals | Set/replace goal |
| DELETE | /api/goals | Remove goal |

### Body Metrics
| Method | Route | Description |
|--------|-------|-------------|
| GET | /api/metrics | History |
| POST | /api/metrics | Log entry |
| DELETE | /api/metrics/:id | Delete entry |

---

## Deployment (Render — Free Tier)

### Option 1: Two services
- **Backend** → Web Service, root dir: `backend`, build: `npm install`, start: `node server.js`
- **Frontend** → Static Site, root dir: `frontend`, build: `npm run build`, publish: `dist`
  - Set environment variable `VITE_API_URL` and update `api.js` baseURL

### Option 2: Single service (backend serves frontend build)
1. Add to `backend/server.js`:
```js
const path = require('path');
app.use(express.static(path.join(__dirname, '../frontend/dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});
```
2. Build frontend: `cd frontend && npm run build`
3. Deploy just the backend folder

---

## Environment Variables

### Backend `.env`
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/fitness-tracker
JWT_SECRET=your_secret_key_here
```

For production, use MongoDB Atlas URI:
```
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/fitness-tracker
```
