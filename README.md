# MineKorean Hosting MVP (Node + React)

## Run

```bash
npm install
npm -w backend run dev
npm -w worker run dev
npm -w frontend run dev
```

- Backend: http://localhost:4000
- Frontend: http://localhost:5173

## Storage

- Default base: `E:/customers/<username>`
- Override with env: `STORAGE_BASE`

## Safer execution mode

Worker supports Docker sandbox mode:

```bash
set USE_DOCKER=true
npm -w worker run dev
```

Requires Docker Desktop running.

## APIs

- `POST /auth/register`
- `POST /auth/login`
- `GET /plans`
- `POST /payments/request` (Bearer)  
  body: `{ planId, depositorName, amountKrw, note? }`
- `GET /subscription/me` (Bearer)
- `POST /files/upload` (Bearer, active subscription required)
- `GET /files` (Bearer)
- `POST /run` (Bearer, active subscription required) -> returns `jobId`
- `GET /run/:jobId` (Bearer) -> returns state/result/logs

### Admin manual approval

Use header `x-admin-token` (default: `change-this-admin-token`, 반드시 환경변수로 변경 권장)

- `GET /admin/payments/pending`
- `POST /admin/payments/:id/approve`
- `POST /admin/payments/:id/reject`

추천 실행:

```bash
set ADMIN_TOKEN=your-strong-token
npm -w backend run dev
```
