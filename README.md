# Smart Student Planner

A full-stack student planner with a React frontend and Node.js + Express backend.

## Features

- JWT-based authentication
- User-scoped reminders, notes, and scheduler events
- Pomodoro timer with preset modes and task logging
- Weekly scheduler view with add/edit capability
- Notes organizer with search, tags, and auto-save
- Dark theme UI with loading/error states

## Setup

1. Install dependencies
   - `cd server && npm install`
   - `cd ../client && npm install`

2. Create environment files
   - `cp server/.env.example server/.env`
   - Set `JWT_SECRET`, `MONGO_URI`, `PORT`

3. Start backend and frontend
   - `cd server && npm run dev`
   - `cd ../client && npm run dev`

## Demo Seed

To populate demo user data, run:

```bash
cd server
npm run seed
```

## Project Structure

- `server/` - Express API, MongoDB models, seed data
- `client/` - React + Vite frontend with protected routes
