# Maintenance Slip Maker

A React app for creating resident maintenance receipts, backed by an Express API and PostgreSQL. Slip numbers are assigned by PostgreSQL, and each completed form downloads as a formatted Word document named `S_no_00001.docx`.

## Requirements

- Node.js 20.19+ (or 22.12+)
- PostgreSQL 14+

## Run locally

1. Create a PostgreSQL database:

   ```sql
   CREATE DATABASE maintenance_slips;
   ```

2. Configure and start the API:

   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```

   Edit `backend/.env` and set `DATABASE_URL` to your PostgreSQL connection string and `JWT_SECRET` to a random secret of at least 32 characters. Then run:

   ```powershell
   npm.cmd install
   npm.cmd run create-admin
   npm.cmd run dev
   ```

   The admin command asks for an email and password in the terminal. The password is hidden when run in an interactive terminal. Database tables are created automatically.

3. In a second terminal, start the frontend:

   ```powershell
   cd frontend\flask
   npm.cmd install
   npm.cmd run dev
   ```

   Open the Vite URL shown in the terminal (usually `http://localhost:5173`). The frontend proxies `/api` requests to the Express API on port 3000.

## Production

Set `CLIENT_ORIGIN` to the frontend origin, build the frontend with `npm.cmd run build` in `frontend\flask`, and run `npm.cmd start` in `backend`. The API serves the built frontend when `frontend/flask/dist` exists. Put the app behind HTTPS in production.

## Features

- Email and password sign-in with expiring bearer tokens and rate-limited login attempts.
- Admin-managed staff accounts, including activation/deactivation and password reset.
- Automatic PostgreSQL serial numbers and validated slip details.
- Formatted `.docx` maintenance receipt downloads with resident, flat, month, services, date, and optional amount.

The receipt name and address are based on the provided reference image. To change them, update the header in `backend/src/document.js` and the matching preview in `frontend/flask/src/App.jsx`.
