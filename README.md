# Fintech API Security Lab

Hands-on Node.js/Express security lab comparing **vulnerable** vs. **hardened** financial account and transfer endpoints.

## Security Scenarios Covered
- **IDOR / Broken Object Level Authorization:** Unchecked account lookup vs. JWT claim verification + ownership/role checks (`canAccessAccount`).
- **Data Masking & Log Redaction:** Masked account numbers in responses and automatic `pino` redaction for sensitive fields (`accountNumber`, `authorization`, `token`, `password`, `pin`).
- **Transfer Hardening:** Strict payload allowlist validation, source ownership checks, insufficient-balance handling, rate limiting (`express-rate-limit`), and idempotency keys.

## Run Tests & Server
```bash
cp .env.example .env
npm test
npm start
```
