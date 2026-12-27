# SocialPost Backend API

Modular Monolith REST API for the **3W – Full Stack Internship Assignment (Task 1: Mini Social Post Application)**.

## Tech Stack
- **Runtime:** Node.js + Express
- **Database:** MongoDB (Mongoose) — **strictly 2 collections**: `users` and `posts`
- **Auth:** JWT (`bcryptjs` + `jsonwebtoken`)
- **Uploads:** Local disk storage via `multer` (served statically from `/uploads`)

## Folder Structure
```text
src/
├── config/          # env validation & MongoDB connection
├── modules/
│   ├── auth/        # model (users), validation, service, controller, routes
│   └── posts/       # model (posts), validation, service, controller, routes
├── shared/
│   ├── middleware/  # auth, multer upload, error handling
│   └── utils/       # ApiError, asyncHandler
├── app.js           # Express app setup
└── server.js        # Entry point
```

## Setup
1. Copy `.env.example` to `.env` and fill in `MONGO_URI` and `JWT_SECRET`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run locally:
   ```bash
   npm run dev
   ```

## API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/signup` — Create account (`{ username, email, password }`)
- `POST /api/auth/login` — Log in (`{ email, password }`)
- `GET /api/auth/me` — Get current authenticated user (Bearer JWT)

### Posts (`/api/posts`)
- `GET /api/posts?page=1&limit=10&filter=all|mine|popular&search=` — Paginated public feed
- `POST /api/posts` — Create post (`multipart/form-data`: `text` and/or `image`) *(JWT)*
- `PATCH /api/posts/:id` — Edit own post text *(JWT)*
- `DELETE /api/posts/:id` — Delete own post & cleanup uploaded image *(JWT)*
- `PATCH /api/posts/:id/like` — Toggle like atomically (stores username) *(JWT)*
- `POST /api/posts/:id/comments` — Add comment (stores username) *(JWT)*
- `DELETE /api/posts/:id/comments/:commentId` — Delete own comment *(JWT)*

### Health
- `GET /api/health` — Server status check
