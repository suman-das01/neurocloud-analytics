# API Documentation

Base URL:

```text
http://localhost:5000/api
```

Authenticated endpoints require:

```http
Authorization: Bearer <jwt_token>
```

## Health

### `GET /health`

Returns backend status.

Response:

```json
{
  "success": true,
  "message": "Cloud Analytics backend is running.",
  "timestamp": "2026-05-13T12:00:00.000Z"
}
```

## Authentication

### `POST /auth/register`

Create a new user account.

Request body:

```json
{
  "name": "Ava Singh",
  "company": "NeuroCloud",
  "email": "ava@example.com",
  "password": "strongpassword123"
}
```

### `POST /auth/login`

Authenticate a user.

Request body:

```json
{
  "email": "ava@example.com",
  "password": "strongpassword123"
}
```

### `GET /auth/me`

Return the current authenticated user profile.

## Analytics

### `GET /analytics`

List analytics records for the authenticated user.

### `POST /analytics`

Create an analytics record.

Example body:

```json
{
  "name": "Acquisition Cluster",
  "source": "aws",
  "category": "traffic",
  "visitors": 4200,
  "activeUsers": 1220,
  "conversions": 190,
  "bounceRate": 24.3,
  "avgSessionDuration": 312,
  "cost": 1500,
  "status": "healthy",
  "recordedAt": "2026-05-13T00:00:00.000Z"
}
```

### `GET /analytics/:id`

Fetch a single analytics record.

### `PUT /analytics/:id`

Update an analytics record.

### `DELETE /analytics/:id`

Delete an analytics record.

### `GET /analytics/overview`

Return aggregate analytics and revenue totals.

### `GET /analytics/trends?metric=visitors&range=30d`

Return chart-ready time series data.

Supported `range` values:

- `7d`
- `30d`
- `90d`

### `GET /analytics/insights`

Return Gemini-backed AI insights. If Gemini is not configured, the backend returns a graceful fallback response.

## Revenue

### `GET /revenue`

List revenue records for the authenticated user.

### `POST /revenue`

Create a revenue record.

Example body:

```json
{
  "title": "Enterprise Contracts",
  "source": "subscription",
  "amount": 22000,
  "expenses": 8000,
  "currency": "USD",
  "growthRate": 12.5,
  "notes": "Quarterly expansion revenue",
  "periodStart": "2026-05-01T00:00:00.000Z",
  "periodEnd": "2026-05-31T00:00:00.000Z"
}
```

### `GET /revenue/:id`

Fetch a single revenue record.

### `PUT /revenue/:id`

Update a revenue record.

### `DELETE /revenue/:id`

Delete a revenue record.

### `GET /revenue/summary`

Return aggregate revenue, expenses, profit, and record count.

## Realtime Events

Socket.io server origin:

```text
http://localhost:5000
```

Authentication:

- Provide the JWT token in `socket.handshake.auth.token`

Important events:

- `socket:connected`
- `dashboard:refresh`
- `analytics:created`
- `analytics:updated`
- `analytics:deleted`
- `revenue:created`
- `revenue:updated`
- `revenue:deleted`
