# Smart Student Planner

Plan smarter. Study better.

Smart Student Planner is a full-stack productivity app for students, combining scheduling, reminders, notes, and a Pomodoro workflow in one place.

## Why This Project

- Manage your study week with a visual scheduler
- Capture quick notes and keep them organized
- Track focused study sessions with Pomodoro
- Keep reminders and events scoped to your account
- Use a clean dashboard experience with protected routes

## Core Features

- JWT-based authentication (register/login)
- Reminders CRUD with per-user data isolation
- Notes CRUD with search-friendly workflow
- Scheduler/events management
- Pomodoro timer state and session logging
- Health endpoint for quick API status checks

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, React Router, Axios |
| Backend | Node.js, Express, JWT |
| Database | MongoDB, Mongoose |
| Dev Tools | Nodemon |

## Quick Start

### 1. Prerequisites

- Node.js 18+
- npm
- MongoDB connection string (local or Atlas)

### 2. Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3. Configure Environment Variables

Create `server/.env`:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
PORT=5000
```

Optional (only if frontend should use a custom API URL): create `client/.env`

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 4. Run Development Servers

Run these in separate terminals:

```bash
# terminal 1
cd server
npm run dev
```

```bash
# terminal 2
cd client
npm run dev
```

Open: http://localhost:5173

## Scripts

### Server

- `npm run dev` - Start backend with Nodemon
- `npm start` - Start backend with Node
- `npm run seed` - Seed demo data

### Client

- `npm run dev` - Start Vite dev server
- `npm run build` - Build production assets
- `npm run preview` - Preview production build locally

## Project Structure

```text
smartstudentplanner/
  client/        # React + Vite app
  server/        # Express API + MongoDB models/routes
  README.md
```

## API Overview

- Base URL (local): `http://localhost:5000/api`
- Health check: `GET /health`
- Auth routes: `/auth`
- Reminders routes: `/reminders`
- Notes routes: `/notes`
- Events routes: `/events`
- Pomodoro routes: `/pomodoro`

## Seeding Demo Data

```bash
cd server
npm run seed
```

## Roadmap Ideas

- Calendar sync (Google/Microsoft)
- Analytics dashboard for study trends
- Notification channels (email/push)
- Improved offline support

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Open a pull request

## License

Add your preferred license here (for example, MIT).
