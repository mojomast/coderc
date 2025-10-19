# API Documentation

## Base URL

```
Development: http://localhost:3001/api
Production: https://api.codercolossusussy.com/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:

```http
Authorization: Bearer <jwt_token>
```

---

## Auth Endpoints

### Discord OAuth Callback

```http
GET /api/auth/discord/callback
```

**Query Parameters:**
- `code` (string, required) - Discord OAuth authorization code

**Response:**
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "user_cuid",
    "username": "RetroHacker",
    "avatar": "https://cdn.discordapp.com/avatars/...",
    "role": "USER"
  }
}
```

### Verify Token

```http
GET /api/auth/verify
```

**Headers:**
- Authorization: Bearer token

**Response:**
```json
{
  "valid": true,
  "user": {
    "userId": "user_cuid",
    "username": "RetroHacker",
    "discordId": "123456789"
  }
}
```

### Logout

```http
POST /api/auth/logout
```

**Response:**
```json
{
  "message": "Logged out successfully"
}
```

---

## User Endpoints

### Get Current User

```http
GET /api/users/me
```

**Headers:**
- Authorization: Bearer token

**Response:**
```json
{
  "user": {
    "id": "user_cuid",
    "username": "RetroHacker",
    "discordId": "123456789",
    "avatar": "https://...",
    "role": "USER",
    "createdAt": "2025-10-16T00:00:00.000Z"
  }
}
```

### Get User by ID

```http
GET /api/users/:userId
```

**Headers:**
- Authorization: Bearer token

**Response:**
```json
{
  "user": {
    "id": "user_cuid",
    "username": "RetroHacker",
    "avatar": "https://...",
    "createdAt": "2025-10-16T00:00:00.000Z",
    "stats": {
      "projects": 5,
      "challenges": 12,
      "followers": 23
    }
  }
}
```

---

## Session Endpoints

### Create Session

```http
POST /api/sessions
```

**Headers:**
- Authorization: Bearer token
- Content-Type: application/json

**Request Body:**
```json
{
  "name": "Collaborative Hackathon",
  "description": "Working on challenge #42",
  "computerId": "computer_cuid",
  "maxUsers": 10
}
```

**Response:**
```json
{
  "session": {
    "id": "session_cuid",
    "name": "Collaborative Hackathon",
    "computerId": "computer_cuid",
    "status": "ACTIVE",
    "createdAt": "2025-10-16T00:00:00.000Z"
  }
}
```

### Get Session

```http
GET /api/sessions/:sessionId
```

**Headers:**
- Authorization: Bearer token

**Response:**
```json
{
  "session": {
    "id": "session_cuid",
    "name": "Collaborative Hackathon",
    "status": "ACTIVE",
    "participants": [
      {
        "userId": "user_cuid_1",
        "username": "RetroHacker",
        "role": "OWNER",
        "joinedAt": "2025-10-16T00:00:00.000Z"
      }
    ]
  }
}
```

### List User Sessions

```http
GET /api/sessions
```

**Headers:**
- Authorization: Bearer token

**Query Parameters:**
- `status` (string, optional) - Filter by ACTIVE, PAUSED, ENDED
- `limit` (number, optional) - Max results (default: 20)
- `offset` (number, optional) - Pagination offset

**Response:**
```json
{
  "sessions": [
    {
      "id": "session_cuid",
      "name": "Collaborative Hackathon",
      "status": "ACTIVE",
      "participantCount": 3,
      "createdAt": "2025-10-16T00:00:00.000Z"
    }
  ],
  "total": 42
}
```

---

## Computer Endpoints

### Create Computer

```http
POST /api/computers
```

**Headers:**
- Authorization: Bearer token
- Content-Type: application/json

**Request Body:**
```json
{
  "name": "My Retro Computer",
  "description": "8-bit goodness",
  "memorySize": 65536,
  "cpuSpeed": 1000000,
  "palette": ["#000000", "#FFFFFF", "#00FF00"],
  "visibility": "PUBLIC"
}
```

**Response:**
```json
{
  "computer": {
    "id": "computer_cuid",
    "name": "My Retro Computer",
    "memorySize": 65536,
    "createdAt": "2025-10-16T00:00:00.000Z"
  }
}
```

---

## Project Endpoints

### Create Project

```http
POST /api/projects
```

**Headers:**
- Authorization: Bearer token
- Content-Type: application/json

**Request Body:**
```json
{
  "name": "Hello World",
  "description": "My first program",
  "computerId": "computer_cuid",
  "sourceCode": "ORG 0x0000\nLDA #0x48\nHLT",
  "visibility": "PUBLIC"
}
```

**Response:**
```json
{
  "project": {
    "id": "project_cuid",
    "name": "Hello World",
    "computerId": "computer_cuid",
    "createdAt": "2025-10-16T00:00:00.000Z"
  }
}
```

### Get Project

```http
GET /api/projects/:projectId
```

**Response:**
```json
{
  "project": {
    "id": "project_cuid",
    "name": "Hello World",
    "sourceCode": "...",
    "author": {
      "id": "user_cuid",
      "username": "RetroHacker"
    },
    "likes": 42,
    "views": 123
  }
}
```

---

## Challenge Endpoints

### List Challenges

```http
GET /api/challenges
```

**Query Parameters:**
- `difficulty` (string) - BEGINNER, EASY, MEDIUM, HARD, EXPERT
- `category` (string) - Challenge category
- `featured` (boolean) - Featured only
- `limit` (number) - Max results
- `offset` (number) - Pagination

**Response:**
```json
{
  "challenges": [
    {
      "id": "challenge_cuid",
      "title": "Add Two Numbers",
      "difficulty": "BEGINNER",
      "category": "Arithmetic",
      "points": 50,
      "featured": true
    }
  ],
  "total": 100
}
```

### Get Challenge

```http
GET /api/challenges/:challengeId
```

**Response:**
```json
{
  "challenge": {
    "id": "challenge_cuid",
    "title": "Add Two Numbers",
    "description": "Write a program...",
    "difficulty": "BEGINNER",
    "testCases": [
      { "input": { "a": 5, "b": 3 }, "output": 8 }
    ],
    "points": 50,
    "submissions": 42,
    "solveRate": 0.85
  }
}
```

### Submit Challenge

```http
POST /api/challenges/:challengeId/submit
```

**Headers:**
- Authorization: Bearer token
- Content-Type: application/json

**Request Body:**
```json
{
  "code": "ORG 0x0000\n...",
  "language": "assembly"
}
```

**Response:**
```json
{
  "submission": {
    "id": "submission_cuid",
    "status": "ACCEPTED",
    "score": 100,
    "executionTime": 42,
    "result": {
      "passed": 5,
      "failed": 0,
      "total": 5
    }
  }
}
```

---

## Error Responses

### 400 Bad Request

```json
{
  "status": "error",
  "message": "Invalid request parameters",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### 401 Unauthorized

```json
{
  "status": "error",
  "message": "Invalid or expired token"
}
```

### 403 Forbidden

```json
{
  "status": "error",
  "message": "You don't have permission to access this resource"
}
```

### 404 Not Found

```json
{
  "status": "error",
  "message": "Resource not found"
}
```

### 429 Too Many Requests

```json
{
  "status": "error",
  "message": "Rate limit exceeded",
  "retryAfter": 60
}
```

### 500 Internal Server Error

```json
{
  "status": "error",
  "message": "Internal server error"
}
```

---

## Rate Limits

- **Anonymous:** 60 requests/hour
- **Authenticated:** 1000 requests/hour
- **Premium:** 5000 requests/hour

Rate limit headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1234567890
```

---

**Last Updated:** 2025-10-16  
**API Version:** v1
