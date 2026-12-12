# Fintech API Security Lab

Hands-on comparison of vulnerable vs. hardened banking API endpoints built with Express, JWT, structured Pino logging, Supertest, and Vitest.

## Security Controls Demonstrated
- **IDOR Prevention:** Enforces ownership check (`account.ownerId === req.user.sub`) before returning account data or executing transfers.
- **Data Masking & Log Redaction:** Masks sensitive account numbers in responses and redacts sensitive fields in structured logs.
- **Input Validation & Idempotency:** Validates transfer payloads and replays/guards duplicate `Idempotency-Key` requests.

## Run Tests & Server
```bash
npm test
cp .env.example .env
npm start
```
