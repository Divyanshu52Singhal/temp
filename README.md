# Blogging Website (Blogify)

>A full-stack blogging platform with a React frontend and TypeScript + Express backend.

## Features
- **Auto-publishing (cron job):** background scheduler that auto-publishes scheduled posts (`node-cron`).
- **Rich Text Editor:** WYSIWYG editor for creating posts (`react-quill`).
- **Theming / Preview:** user-selectable theme support and live preview components.
- **Authentication & Authorization:** JWT-based auth for protected routes and profile management.
- **Media Uploads:** server-served `/uploads` directory for post images and avatars.
- **Analytics & Dashboard:** basic analytics endpoints and dashboard UI for authors.

## Overview
- Frontend: React (TypeScript) in `client/`.
- Backend: Express + TypeScript in `server/` (MongoDB via Mongoose).

## Prerequisites
- Node.js (v16+ recommended)
- npm or yarn
- MongoDB instance (local or cloud)
- For Windows users: Git Bash, WSL, or adapt commands where `rm -rf` is used in scripts

## Environment variables (server)
Create a `.env` file inside the `server/` folder with at least:

- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — secret key for signing JWT tokens
- `PORT` — (optional) port for server (default: `5000`)

Example `server/.env`:

```
MONGODB_URI=mongodb://localhost:27017/blogify
JWT_SECRET=
PORT=5000
```

## Install & Run

1. Backend

```
cd server
npm install
# development (auto-reload)
npm run dev

# build and run (production)
npm run build
npm run start
```

Notes:
- `npm run dev` uses `ts-node-dev` for fast TypeScript restarts.
- `npm run clean` uses `rm -rf dist` (use an equivalent on Windows if needed).

2. Frontend

```
cd client
npm install
npm start

# create production build
npm run build
```

The frontend expects the API at `http://localhost:5000` by default. To change that, update `client/src/utils/api.ts` (the `API_BASE_URL` constant) or replace it with an env-based approach.

## Project Structure (top-level)

- `client/` — React app
- `server/` — Express API (TypeScript)
  - `models/` — Mongoose models
  - `routes/` — Express routes
  - `middleware/` — auth and other middleware

## Important Notes
- Media files are served from the server at `/uploads` (see `server.ts`). Ensure the `uploads` folder exists or your image upload code creates it.
- Server uses a scheduled job (`node-cron`) that runs periodically to auto-publish scheduled posts.
- JWT authentication requires `JWT_SECRET` to be set.

## Common Troubleshooting
- MongoDB connection errors: confirm `MONGODB_URI` and that your DB is reachable.
- On Windows, if `rm -rf` fails, run an equivalent PowerShell command: `Remove-Item -Recurse -Force .\\dist` or use Git Bash.

## Next steps / Recommendations
- Add a root-level package.json with convenience scripts (optional) to start both client and server with one command (e.g., using `concurrently`).
- Externalize `API_BASE_URL` into build-time env vars for the client.

## License
Specify a license if you intend to open-source this project.