const express = require("express");
const crypto = require("crypto");
const { state, recordAudit } = require("../../data/accountsStore");
const { verifyJwt, canAccessAccount } = require("../../middleware/auth");
const { sensitiveActionLimiter } = require("../../middleware/rateLimit");
const { validateTransferPayload } = require("../../middleware/validate");
const logger = require("../../utils/logger");
const router = express.Router();
function maskAccountNumber(num) {
  const s = String(num || "");
  return s.length <= 4 ? "****" : "****-****-" + s.slice(-3);
}
function payloadFingerprint(body) {
  return crypto.createHash("sha256").update(JSON.stringify({ from: body.fromAccountId, to: body.toAccountId, amount: body.amount })).digest("hex");
}
router.get("/accounts", verifyJwt, (req, res) => {
  const owned = Object.values(state.accounts).filter((a) => a.ownerId === req.user.id || req.user.role === "auditor").map((acc) => ({ id: acc.id, ownerId: acc.ownerId, maskedAccountNumber: maskAccountNumber(acc.accountNumber), balance: acc.balance, currency: acc.currency }));
  return res.json({ accounts: owned });
});
router.get("/audit-logs", verifyJwt, (req, res) => {
  if (req.user.role !== "auditor") return res.status(403).json({ error: "Forbidden", message: "Auditor role required" });
  return res.json({ total: state.auditLogs.length, logs: state.auditLogs });
});
router.get("/accounts/:id", verifyJwt, (req, res) => {
  const acc = state.accounts[req.params.id];
  if (!acc) return res.status(404).json({ error: "Not Found", message: "Account not found" });
  if (!canAccessAccount(req.user, acc)) {
    logger.warn({ actorId: req.user.id, targetAccountId: acc.id }, "Blocked unauthorized account read (IDOR attempt)");
    recordAudit("IDOR_READ_BLOCKED", { actorId: req.user.id, targetAccountId: acc.id });
    return res.status(403).json({ error: "Forbidden", message: "You do not own this account" });
  }
  return res.json({ account: { id: acc.id, ownerId: acc.ownerId, maskedAccountNumber: maskAccountNumber(acc.accountNumber), balance: acc.balance, currency: acc.currency } });
});
router.post("/transfers", verifyJwt, sensitiveActionLimiter, validateTransferPayload, (req, res) => {
  const { fromAccountId, toAccountId, amount, idempotencyKey } = req.body;
  const fp = payloadFingerprint(req.body);
  if (idempotencyKey && state.idempotencyCache[idempotencyKey]) {
    const cached = state.idempotencyCache[idempotencyKey];
    if (cached.fingerprint !== fp) {
      recordAudit("IDEMPOTENCY_CONFLICT", { actorId: req.user.id, idempotencyKey });
      return res.status(409).json({ error: "Conflict", message: "Idempotency-Key already used with different payload" });
    }
    return res.status(200).json({ idempotentReplay: true, ...cached.response });
  }
  const src = state.accounts[fromAccountId];
  const dst = state.accounts[toAccountId];
  if (!src || !dst) return res.status(404).json({ error: "Not Found", message: "Source or destination account not found" });
  if (!canAccessAccount(req.user, src)) {
    logger.warn({ actorId: req.user.id, fromAccountId }, "Blocked unauthorized transfer attempt");
    recordAudit("UNAUTHORIZED_TRANSFER_BLOCKED", { actorId: req.user.id, fromAccountId });
    return res.status(403).json({ error: "Forbidden", message: "Source account does not belong to authenticated user" });
  }
  if (src.balance < amount) return res.status(409).json({ error: "Conflict", message: "Insufficient balance" });
  src.balance -= amount;
  dst.balance += amount;
  const response = { status: "completed", fromAccountId: src.id, toAccountId: dst.id, amount, remainingBalance: src.balance };
  if (idempotencyKey) state.idempotencyCache[idempotencyKey] = { fingerprint: fp, response };
  recordAudit("TRANSFER_COMPLETED", { actorId: req.user.id, fromAccountId: src.id, toAccountId: dst.id, amount });
  logger.info({ actorId: req.user.id, fromAccountId: src.id, toAccountId: dst.id, amount, accountNumber: src.accountNumber }, "Transfer completed");
  return res.status(201).json(response);
});
module.exports = router;
