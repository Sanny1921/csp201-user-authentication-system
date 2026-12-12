# User Authentication System

CSP201 Full Stack Web Development assignment. A signup and login application built with React, Express and MongoDB, with passwords hashed by bcrypt and sessions handled by JSON Web Tokens.

## What it does

- Register a new user (name, email, password). The password is hashed with bcrypt (10 salt rounds) before it is saved. The plain password is never stored.
- Log in with email and password. A JWT is generated on success and sent back to the browser.
- The dashboard only loads with a valid token. It shows the logged in user's name, email, role and join date, all read from the protected API.
- Dashboard API routes are protected by JWT middleware. A request with no token, a broken token or an expired token gets a 401.
- Log out. The token is revoked on the server, so it stops working immediately.
- Bonus - token expiry: tokens expire after `JWT_EXPIRES_IN` (15 minutes by default). The dashboard shows a live countdown and sends the user back to the login page when the token expires.
- Bonus - authorization: users have a role (`user` or `admin`). `GET /api/users` is admin only and returns 403 for a normal user.

## Tech stack

| Layer | Used |
| --- | --- |
| Frontend | React 18, React Router, Vite |
| Backend | Node.js, Express 4 |
| Database | MongoDB with Mongoose |
| Auth | bcrypt (password hashing), jsonwebtoken (JWT) |

## Project structure

```
csp201-user-authentication-system/
├── backend/
│   ├── config/db.js              MongoDB connection
│   ├── controllers/              register, login, logout, me, profile, users
│   ├── middleware/auth.js        JWT protect middleware + role authorization
│   ├── models/User.js            schema, bcrypt hashing hook, password compare
│   ├── routes/                   /api/auth and /api/users routes
│   ├── utils/generateToken.js    JWT signing with expiry
│   ├── utils/tokenBlacklist.js   revoked tokens after logout
│   ├── .env.example              environment values to set
│   └── server.js                 Express app
├── frontend/
│   ├── src/pages/                Signup, Login, Dashboard
│   ├── src/context/AuthContext.jsx  session state (token + user)
│   ├── src/components/ProtectedRoute.jsx
│   ├── src/api.js                fetch wrapper that adds the JWT
│   └── vite.config.js            dev proxy /api -> localhost:5000
├── screenshots/                  screenshots of the working app
└── README.md
```

## How to run it

### 1. What you need

- Node.js 18 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and set these values:

| Variable | What to put |
| --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/user_auth_db` for a local MongoDB. For Atlas use your `mongodb+srv://...` string. |
| `JWT_SECRET` | Any long random string. Keep it private. |
| `JWT_EXPIRES_IN` | Token lifetime, for example `15m`, `1h` or `7d`. |
| `PORT` | `5000` unless something else is already using it. |
| `SERVE_FRONTEND` | `true` only if you want Express to serve the built React app from the same URL. |

Start the API:

```bash
npm start
```

You should see:

```
MongoDB connected: 127.0.0.1/user_auth_db
Server running on http://localhost:5000
```

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards every `/api` call to the backend on port 5000, so both must be running.

If you would rather run one server only, build the frontend and let Express serve it:

```bash
cd frontend
npm run build
cd ../backend
SERVE_FRONTEND=true npm start
```

Then open http://localhost:5000.

### 4. Try it

1. Open the app and click **Sign up**. Fill the form and submit. You land on the dashboard.
2. On the dashboard, click **Same route without token**. The same route returns **401 Unauthorized**.
3. Click **GET /api/users (admin only)**. A normal user gets **403 Forbidden**.
4. Click **Log out**. You go back to the login page, and the old token is rejected from then on.
5. Log in again. To watch the token expire quickly, set `JWT_EXPIRES_IN=5s` in `.env`, restart the backend and log in. The countdown on the dashboard reaches zero and you are sent back to the login page with "Your session expired".

## API endpoints

| Method | Endpoint | Access | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create a user, hash the password, return a JWT |
| POST | `/api/auth/login` | Public | Check email + password, return a JWT |
| GET | `/api/auth/me` | JWT required | Info about the logged in user |
| POST | `/api/auth/logout` | JWT required | Revoke the current token |
| GET | `/api/users/profile` | JWT required | Example protected route |
| GET | `/api/users` | JWT + admin role | List all users |
| GET | `/api/health` | Public | Health check |

Every protected route expects the header `Authorization: Bearer <token>`.

Example with curl:

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Sanny Kumar","email":"sanny@example.com","password":"Demo@123"}'

curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"sanny@example.com","password":"Demo@123"}'

curl http://localhost:5000/api/users/profile \
  -H "Authorization: Bearer <token from the login response>"
```

## How the authentication works

1. **Signup.** `User.create()` triggers a Mongoose `pre('save')` hook that salts and hashes the password with bcrypt before the document is written. The `password` field also has `select: false`, so it is not returned by ordinary queries.
2. **Login.** The controller loads the user with `+password`, compares the typed password with `bcrypt.compare`, and signs a JWT holding the user id with an expiry.
3. **Protected routes.** `middleware/auth.js` reads the `Authorization` header, rejects a missing, revoked or invalid token, checks the expiry, loads the user and puts it on `req.user`. Routes only run after that.
4. **Authorization.** `authorize('admin')` checks `req.user.role` after authentication and returns 403 when the role is not allowed.
5. **Logout.** The token is added to a revoked list that the middleware checks on every request, so a logged out token cannot be reused even though the token itself is still well formed.
6. **Expiry.** The token carries `exp`. The middleware answers `401` with code `TOKEN_EXPIRED` once it passes, and the dashboard countdown logs the user out at the same moment.

## What was tested

The API was run against a real MongoDB and every case below was checked with curl. All 18 checks passed.

| Check | Result |
| --- | --- |
| `GET /api/health` | 200 |
| Register a new user | 201, user returned, JWT returned |
| Register the same email again | 409 "An account with this email already exists" |
| Register with a 3 character password | 400 "Password must be at least 6 characters" |
| Login with a wrong password | 401 "Invalid email or password" |
| Login with the right password | 200, JWT returned |
| Stored password in MongoDB | `$2b$10$...` bcrypt hash, plain password not stored |
| `GET /api/auth/me` with the token | 200, correct user |
| `GET /api/users/profile` with the token | 200 |
| `GET /api/users/profile` with no token | 401 "Not authorized, no token provided" |
| `GET /api/users/profile` with a broken token | 401 "Not authorized, token is invalid" |
| `GET /api/users` as a normal user | 403 "Role 'user' is not allowed to access this resource" |
| `GET /api/users` after the user was made admin | 200, user list |
| `POST /api/auth/logout` | 200, token revoked |
| `GET /api/auth/me` with the revoked token | 401 "Session ended, please log in again" |
| Login on a server set to `JWT_EXPIRES_IN=5s` | 200 |
| Same token used 7 seconds later | 401 "Session expired, please log in again" (`TOKEN_EXPIRED`) |

The UI was driven in a real browser for the same flows. Screenshots are in `screenshots/`:

| File | Shows |
| --- | --- |
| `01-signup-page.png` | Signup form |
| `02-signup-filled.png` | Signup form filled in |
| `03-dashboard.png` | Dashboard after signup, with user info, token times and countdown |
| `04-no-token-401.png` | Protected route called with no token: 401 |
| `05-forbidden-403.png` | Admin only route as a normal user: 403 |
| `06-profile-200.png` | Protected route with the JWT: 200 |
| `07-logout-notice.png` | After logout, back on the login page |
| `08-token-expiry-countdown.png` | Dashboard with a token that expires in a few seconds |
| `09-session-expired.png` | Token expired: sent back to login with a message |

## Notes and limits

- Revoked tokens are kept in memory. Restarting the backend clears the list. A production app would store it in Redis or a MongoDB collection so every server instance sees it.
- The JWT is kept in `localStorage`, which is simple and common for assignments. Production apps often use an httpOnly cookie instead.
- There is no email verification or password reset. Neither is part of the brief.
- To make a user an admin, change their `role` in the `users` collection in MongoDB, then log in again.
