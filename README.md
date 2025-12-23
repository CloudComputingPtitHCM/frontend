# Frontend (React) for OnlineCourse

This is a minimal React frontend scaffold placed in `frontend/`.

Quick start

```powershell
cd frontend
npm install
npm start
```

Notes
- The frontend expects backend API at `REACT_APP_API_URL` (defaults to `http://localhost:8080`).
- Auth uses JWT stored in `localStorage` under key `oc_token`.
- API endpoints are assumed; adjust paths in `src/lib/api.js` to match your backend.

Pages implemented (minimal):
- Login (`/login`)
- Register (`/register`)
- Courses list (`/courses`)
- Course detail (`/courses/:id`)
- Quiz (`/quiz/:id`) (stubbed questions)
- Payment (stub)

You can replace with your own UI framework or add styling as needed.
