# HelpJi local development setup

## Install dependencies (run once)

```bash
npm run install:all
```

## Start frontend and backend together

```bash
npm run dev
```

The frontend runs at http://localhost:5173 and the API runs at http://localhost:5000.

## Verify the backend

Open http://localhost:5000/api/health. The backend must report a healthy response before using signup/login.

## Database

The backend reads `backend/.env`. Copy `backend/.env.example` to `backend/.env` if you need custom settings. In development it first tries `mongodb://localhost:27017/helpji`; if that fails, it attempts to start `mongodb-memory-server` (data in this fallback is temporary and is lost when the backend stops). For persistent data, install/run MongoDB locally or set `MONGODB_URI` to a MongoDB database you control.

The frontend API URL is configured in `frontened/.env` as `VITE_API_URL=http://localhost:5000/api`. Restart Vite after changing environment variables.

Do not commit `.env` files or share database passwords, JWT secrets, Firebase private keys, or payment credentials.
