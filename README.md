# File Sharing API

Node.js, Express, MongoDB, JWT, local or S3-compatible storage.

## Setup

1. Install Node.js 18+.
2. Install MongoDB locally or use Docker.
3. Copy `.env.example` to `.env` and set secrets.
4. `npm install`
5. `npm run dev`

API: `http://localhost:5000`  
Swagger: `http://localhost:5000/api-docs`  
Health: `http://localhost:5000/api/health`

## Docker

Configure `.env`, then run `docker compose up --build`.

## Tests

`npm test` (uses MongoDB Memory Server; initial test run may download a MongoDB binary).

## Storage

Default is local disk. To use S3-compatible storage, configure `STORAGE_DRIVER=s3` and S3 settings in `.env`.

## Routes

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Health |
| POST | `/api/auth/register` | No | Register |
| POST | `/api/auth/login` | No | Login |
| POST | `/api/files/upload` | Yes | Upload (multipart field `file`) |
| GET | `/api/files` | Yes | List own files |
| GET | `/api/files/storage/usage` | Yes | Quota |
| GET | `/api/files/:id` | Yes | File metadata |
| GET | `/api/files/:id/download` | Yes | Stream download |
| DELETE | `/api/files/:id` | Yes | Soft delete |
| POST | `/api/shares/:fileId/create` | Yes | Create share |
| GET | `/api/shares/my/list` | Yes | List shares |
| DELETE | `/api/shares/revoke/:shareId` | Yes | Revoke share |
| GET | `/api/shares/:token` | No | View share metadata |
| POST | `/api/shares/:token/download` | No | Download shared file |

## Share expiry

Allowed values: `1m`, `5m`, `15m`, `1h`, `6h`, `12h`, `1d`, `7d`, `30d`.

## Upload types

PDF, PNG, JPEG, TXT, DOC, DOCX, XLS, XLSX. Max size defaults to 5 MB.
