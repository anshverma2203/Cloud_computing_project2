# CloudWise

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** YOUR_NAME
- **Roll Number:** YOUR_ROLL_NO
- **Problem:** Cloud Hackathon 2026 (25VA302) - Problem 2
- **Summary:** Web app recommending IaaS, PaaS, or SaaS with estimated monthly cloud costs.

## 2. System Parameters and Where They Are Set

All pricing rates, allowed dropdown values, and the problem number are stored in one file: `backend/config.js`.

| Model | Base Cost (INR) | Per User (INR) | Per GB Storage (INR) |
| --- | --- | --- | --- |
| IaaS | 800 | 0.5 | 5 |
| PaaS | 500 | 1 | 8 |
| SaaS | 0 | 15 | 2 |

Cost formula (illustrative estimates, not actual cloud provider rates):

```text
monthly cost = base + (users * per_user) + (storage_gb * per_gb)
```

Recommendation rules are checked in this order inside `backend/utils/advisor.js`:

1. Custom code needed = `no` -> **SaaS**
2. Server control needed = `full` -> **IaaS**
3. Server control needed = `some` and cloud skill = `high` -> **IaaS**
4. Otherwise -> **PaaS**

Environment variables (documented in `.env.example`, never committed with real values):

- `DATABASE_URL` - Neon Postgres connection string
- `JWT_SECRET` - secret key for signing login tokens
- `ROLL_NO` - returned by `GET /health`
- `FRONTEND_URL` - allowed CORS origin for the React frontend
- `VITE_API_URL` - backend API URL used by the Vite frontend
- `RENDER_GIT_COMMIT` - automatically provided by Render (first 7 characters returned by `/health`)

## 3. Technical Architecture

![CloudWise Architecture](docs/architecture.png)

| Layer | Service | Service Model | Why Used |
| --- | --- | --- | --- |
| Frontend | React (Vite) on Vercel | PaaS / Static Hosting | Fast global builds, automatic deploys from GitHub, free HTTPS, no server management. |
| Backend API | Node.js + Express on Render | PaaS | Simple REST API hosting directly from GitHub with environment variables and automatic git commit SHA. |
| Database | Neon PostgreSQL | DBaaS (managed PaaS) | Serverless Postgres with persistent storage for users and saved history so the backend stays stateless. |
| Source Code | GitHub (public repo) | SaaS | Version control and automatic CI/CD triggers for both Vercel and Render. |

## 4. Proof of Zero Cost

- **GitHub:** Free public repository (no card required).
- **Vercel:** Hobby free plan for the React frontend (no card required).
- **Render:** Free web service plan for the Express API (no card required).
- **Neon:** Free tier serverless Postgres database (no card required).
- No paid plans, add-ons, or credit cards are used anywhere in this project.

## 5. Scaling to 800 Users

- **What fails first:** On free tiers, the backend web service on Render sleeps when idle (cold start latency) and runs on a single small instance with limited CPU/RAM. Under 800 active users, request queuing, slow response times, and Postgres connection limits on the database tier would be the first bottlenecks.
- **How elasticity helps:** Because the Express API is stateless (JWT auth, no local session files or in-memory state), multiple backend instances can be added horizontally behind a load balancer during peak traffic and scaled back down afterward. On the database side, connection pooling and serverless autoscaling (as in Neon) let compute handle spikes without upgrading permanently, while Vercel's CDN already serves static frontend files to 800+ users easily.

## 6. Setup and API

### Local Setup

1. Clone the repository and install dependencies:
   ```bash
   cd backend
   npm install
   cd ../frontend
   npm install
   ```
2. Copy `.env.example` values into `backend/.env` and `frontend/.env`.
   - If you have a Neon database URL, put it in `DATABASE_URL` and the server automatically runs `backend/db/schema.sql` on startup.
   - If `DATABASE_URL` is left blank locally, the backend falls back to a local dev JSON file (`backend/db/.local-store.json`, ignored by Git) so you can test right away on localhost.
3. Start the backend (runs on `http://localhost:5000`):
   ```bash
   cd backend
   npm run dev
   ```
4. Start the frontend in a second terminal (runs on `http://localhost:5173`):
   ```bash
   cd frontend
   npm run dev
   ```

### API Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | No | Returns `roll_no`, `problem`, and 7-char `commit` |
| POST | `/api/auth/signup` | No | Register a new user (bcrypt hashed password + JWT) |
| POST | `/api/auth/login` | No | Log in and receive a JWT |
| POST | `/api/advice` | Bearer JWT | Validate input, compute recommendation & costs, save to DB |
| GET | `/api/advice` | Bearer JWT | List only the logged-in user's history |
| GET | `/api/advice/:id` | Bearer JWT | View one record (owner only) |
| DELETE | `/api/advice/:id` | Bearer JWT | Delete one record (owner only) |

Example `GET /health` response:

```json
{ "roll_no": "YOUR_ROLL_NO", "problem": 2, "commit": "a1b2c3d" }
```

## 7. Important Links

- **Live Demo (GitHub Pages):** `https://anshverma2203.github.io/Cloud_computing_project2/`
- **Health Check (Render):** `https://YOUR-RENDER-APP.onrender.com/health`
- **GitHub Repository:** `https://github.com/anshverma2203/Cloud_computing_project2`
- **Demo Video:** `https://YOUR-VIDEO-LINK`

## 8. Declaration

- **Own work:** Replace this line with what you designed, coded, configured, deployed, and tested yourself (e.g., setting up Neon/Render/Vercel, filling in parameters, verifying API and UI, preparing the demo).
- **AI tools used:** Replace this line honestly with the AI tools used (for example, Antigravity for drafting the initial project structure and debugging help).
