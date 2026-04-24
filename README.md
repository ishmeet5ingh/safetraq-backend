# SafeTraq Backend

SafeTraq Backend is the Node.js and TypeScript API for the SafeTraq personal-safety platform.

It powers:
- authentication
- user profile and live location updates
- trusted circles and invites
- live sharing sessions
- emergency SOS creation
- socket-based real-time session and location events

## Product Context

SafeTraq is built around privacy-aware personal safety.

Instead of permanent location broadcasting, the backend supports:
- temporary live sessions
- trusted-circle-based visibility
- invite-driven access
- emergency alerts tied to the current session and location
- socket updates for near-real-time tracking

## Tech Stack

- Node.js
- Express 5
- TypeScript
- MongoDB with Mongoose
- Socket.IO
- JWT authentication
- Zod validation
- Helmet, CORS, and Morgan

## Backend Responsibilities

### Authentication
- register users
- authenticate logins
- issue JWTs for API and socket access

### Users
- return the authenticated profile
- update the user’s current location
- expose a live-users query

### Trusted Circles
- create circles
- fetch all circles available to the current user
- invite members by email
- accept or decline circle invites
- fetch a circle by id
- list active sharers inside a circle

### Live Sessions
- start a live sharing session
- fetch the active session
- fetch a session by id
- pause a session
- resume a session
- stop a session
- persist incoming session location updates

### SOS
- create an SOS alert tied to the current user and optional session

### Realtime Sockets
- authenticate socket clients with JWT
- join and leave session rooms
- broadcast session location updates
- broadcast live user status changes

## Project Structure

```text
src/
  config/        Environment and database setup
  middleware/    Auth, validation, and error handling
  models/        Mongoose models
  modules/
    auth/        Register and login
    user/        Profile and live user/location operations
    circle/      Trusted circles and invite flows
    session/     Live session lifecycle
    sos/         Emergency alert creation
  sockets/       Socket.IO server and realtime events
  types/         Express and socket typings
  utils/         Shared helpers
```

## API Overview

Base path:

```text
/api
```

### Health

- `GET /health`

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`

### Users

- `GET /api/users/profile`
- `PUT /api/users/location`
- `GET /api/users/live`

### Circles

- `GET /api/circles`
- `POST /api/circles`
- `GET /api/circles/invites/pending`
- `PATCH /api/circles/invites/:inviteId/accept`
- `PATCH /api/circles/invites/:inviteId/decline`
- `GET /api/circles/:circleId`
- `POST /api/circles/:circleId/invite`
- `GET /api/circles/:circleId/active-sharers`

### Sessions

- `GET /api/sessions/active`
- `POST /api/sessions`
- `GET /api/sessions/:sessionId`
- `PATCH /api/sessions/:sessionId/pause`
- `PATCH /api/sessions/:sessionId/resume`
- `PATCH /api/sessions/:sessionId/stop`

### SOS

- `POST /api/sos`

## Socket Events

Important flows from [src/sockets/socket.ts](/Users/ishmeetsingh/Desktop/safetraq/safetraq-backend/src/sockets/socket.ts):

Client to server:
- `session:join`
- `session:leave`
- `session:location:update`
- `tracking:update-location`

Server to client:
- `tracking:connected`
- `tracking:user-status-changed`
- `tracking:user-location-updated`
- `session:joined`
- `session:left`
- `session:location:broadcast`
- `app:error`

## Environment Variables

Defined in [env.ts](/Users/ishmeetsingh/Desktop/safetraq/safetraq-backend/src/config/env.ts):

```env
NODE_ENV=development
PORT=5002
MONGODB_URI=mongodb://localhost:27017/safetraq
JWT_SECRET=replace-with-a-long-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:8081
```

Notes:
- `MONGODB_URI` is required
- `JWT_SECRET` must be at least 8 characters
- `CLIENT_URL` is optional and used by CORS and Socket.IO

## Run Locally

### Install dependencies

```sh
npm install
```

### Start in development

```sh
npm run dev
```

### Type-check

```sh
npm run typecheck
```

### Build

```sh
npm run build
```

### Start production build

```sh
npm start
```

## Startup Flow

When the server starts:
1. environment variables are validated
2. MongoDB connection is established
3. the Express app is mounted on an HTTP server
4. Socket.IO is initialized on the same server

See:
- [server.ts](/Users/ishmeetsingh/Desktop/safetraq/safetraq-backend/src/server.ts)
- [app.ts](/Users/ishmeetsingh/Desktop/safetraq/safetraq-backend/src/app.ts)

## Security and Validation

- JWT-protected routes use auth middleware
- request body, params, and query validation uses Zod
- Helmet adds HTTP hardening
- CORS is limited by `CLIENT_URL` when provided

## Development Notes

- This backend is intended to work with the SafeTraq mobile app in the sibling repo folder.
- Active session and circle presence flows depend on both REST and socket communication.
- If you are testing location or session flows, make sure the mobile app and backend use matching API and socket URLs.
