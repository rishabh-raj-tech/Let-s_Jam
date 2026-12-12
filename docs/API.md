# Let's Jam — Backend API Contract

Base URL (local): `http://localhost:3001`  
Base URL (production): `https://<your-render-service>.onrender.com`  

The frontend should configure this via `VITE_API_URL` (no trailing slash), e.g.:
```env
VITE_API_URL=https://lets-jam-api.onrender.com
```

All endpoints return JSON (`Content-Type: application/json`). Payloads are kept minimal for mobile browsers (Instagram in-app browser, Safari, Chrome).

---

## CORS Configuration

The backend uses environment-based CORS via `CORS_ORIGINS` (comma-separated list of allowed origins).
- Example: `CORS_ORIGINS=https://lets-jam.vercel.app,http://localhost:5173`
- Requests with no `Origin` header (e.g. mobile in-app webviews or curl) are allowed.
- Allowed methods: `GET, POST, OPTIONS`
- Allowed headers: `Content-Type, Authorization`

---

## Game Rules & Constants

### Founders (Levels 1–5)
| Level | Founder |
|-------|---------|
| 1 | `Mark Zuckerberg` |
| 2 | `Jeff Bezos` |
| 3 | `Mukesh Ambani` |
| 4 | `Jensen Huang` |
| 5 | `Elon Musk` |

### Card Rarity Rules
Computed server-side from `level_reached` (1–5) and `outcome` (`"won"` | `"lost"`):
- Losing level 1 (`level_reached: 1, outcome: "lost"`): `"None"` (no card)
- Losing level 2 (`level_reached: 2, outcome: "lost"`): `"Common"`
- Losing level 3 (`level_reached: 3, outcome: "lost"`): `"Normal"`
- Losing level 4 (`level_reached: 4, outcome: "lost"`): `"Unique"`
- Losing level 5 (`level_reached: 5, outcome: "lost"`): `"Rare"`
- Winning level 5 (`level_reached: 5, outcome: "won"`): `"Legendary Gold"`

### Score Range
- Integer between `0` and `10000` (inclusive).

---

## Endpoints

### 1. Health Check
`GET /api/health`

**Response `200 OK`**
```json
{
  "status": "ok",
  "storage": "supabase",
  "timestamp": "2026-12-12T12:00:00.000Z"
}
```
`storage` is `"supabase"` or `"local-fallback"` (development only).

---

### 2. Create / Register Guest Player
`POST /api/players`

Creates a guest player with a unique `id` (UUID) and `session_id`.

**Request Body**
```json
{
  "name": "Aditya",
  "session_id": "optional-client-session-id",
  "photo_url": "https://example.com/avatar.jpg"
}
```
- `name` (string, **required**): 1–50 characters, trimmed.
- `session_id` (string, optional): Client-generated session ID; server generates a UUID if omitted.
- `photo_url` (string, optional): URL or data URL of uploaded profile photo from mobile camera/gallery.

**Response `201 Created`**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Aditya",
  "session_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "photo_url": "https://example.com/avatar.jpg",
  "created_at": "2026-12-12T12:00:00.000Z"
}
```

**Error `400 Bad Request`**
```json
{
  "error": "Validation error",
  "details": ["name is required and must be 1-50 characters"]
}
```

---

### 3. Save Game Result
`POST /api/results`

Saves a completed game run and computes `card_rarity` and `founder_reached` if not provided.

**Request Body**
```json
{
  "player_id": "550e8400-e29b-41d4-a716-446655440000",
  "player_name": "Aditya",
  "level_reached": 5,
  "founder_reached": "Elon Musk",
  "score": 8450,
  "villains_defeated": 5,
  "outcome": "won"
}
```
- `player_id` (string UUID, **required**)
- `player_name` (string, **required**): 1–50 characters
- `level_reached` (integer, **required**): `1` to `5`
- `founder_reached` (string, optional): One of the 5 founders; defaults to the founder for `level_reached`
- `score` (integer, **required**): `0` to `10000`
- `villains_defeated` (integer, **required**): `0` to `5`
- `outcome` (string, **required**): `"won"` or `"lost"`

**Response `201 Created`**
```json
{
  "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "player_id": "550e8400-e29b-41d4-a716-446655440000",
  "player_name": "Aditya",
  "level_reached": 5,
  "founder_reached": "Elon Musk",
  "score": 8450,
  "villains_defeated": 5,
  "outcome": "won",
  "card_rarity": "Legendary Gold",
  "created_at": "2026-12-12T12:05:00.000Z"
}
```

**Error `400 Bad Request`**
```json
{
  "error": "Validation error",
  "details": ["score must be an integer between 0 and 10000"]
}
```

---

### 4. Get Power Card / Result by ID
`GET /api/results/:id`

Retrieves a completed game result for sharing or rendering the Power Card.

**Response `200 OK`**
```json
{
  "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "player_id": "550e8400-e29b-41d4-a716-446655440000",
  "player_name": "Aditya",
  "level_reached": 5,
  "founder_reached": "Elon Musk",
  "score": 8450,
  "villains_defeated": 5,
  "outcome": "won",
  "card_rarity": "Legendary Gold",
  "created_at": "2026-12-12T12:05:00.000Z"
}
```

**Error `404 Not Found`**
```json
{
  "error": "Result not found"
}
```

---

### 5. Create Shareable Challenge
`POST /api/challenges`

Generates a unique short challenge ID so friends can try to beat the player's score.

**Request Body**
```json
{
  "player_name": "Aditya",
  "score": 8450,
  "result_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
}
```
- `player_name` (string, **required**): 1–50 characters
- `score` (integer, **required**): `0` to `10000`
- `result_id` (string UUID, optional)

**Response `201 Created`**
```json
{
  "id": "jam-x7k9p2",
  "player_name": "Aditya",
  "score": 8450,
  "result_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "created_at": "2026-12-12T12:06:00.000Z"
}
```

---

### 6. Get Challenge by ID
`GET /api/challenges/:id`

Retrieves the challenger's name and target score when a friend opens a shared challenge URL.

**Response `200 OK`**
```json
{
  "id": "jam-x7k9p2",
  "player_name": "Aditya",
  "score": 8450,
  "result_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "created_at": "2026-12-12T12:06:00.000Z"
}
```

**Error `404 Not Found`**
```json
{
  "error": "Challenge not found"
}
```

---

### 7. Join Waitlist
`POST /api/waitlist`

Registers a user for the Jammie.ai waitlist. Prevents duplicate email registrations.

**Request Body**
```json
{
  "name": "Aditya",
  "email": "aditya@example.com"
}
```
- `name` (string, **required**): 1–100 characters
- `email` (string, **required**): Valid email format (normalized to lowercase)

**Response `201 Created`**
```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "name": "Aditya",
  "email": "aditya@example.com",
  "created_at": "2026-12-12T12:10:00.000Z"
}
```

**Error `409 Conflict`** (duplicate email)
```json
{
  "error": "Email already registered on waitlist"
}
```

**Error `400 Bad Request`**
```json
{
  "error": "Validation error",
  "details": ["email must be a valid email address"]
}
```

---

### 8. Get Leaderboard
`GET /api/leaderboard`

Returns top scores (default limit 10, max 50 via `?limit=10`).

**Response `200 OK`**
```json
{
  "entries": [
    {
      "id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      "player_name": "Aditya",
      "score": 8450,
      "level_reached": 5,
      "founder_reached": "Elon Musk",
      "card_rarity": "Legendary Gold",
      "created_at": "2026-12-12T12:05:00.000Z"
    }
  ]
}
```
