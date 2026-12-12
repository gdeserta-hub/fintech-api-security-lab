const express = require("express");
const { state } = require("../../data/accountsStore");
const { verifyJwt, canAccessAccount } = require("../../middleware/auth");
const { sensitiveActionLimiter } = require("../../middleware/rateLimit");
const { validateTransferPayload } = require("../../middleware/validate");
const logger = require("../../utils/logger");

const router = express.Router();

function maskAccountNumber(num) {
  const s = String(num || "");
  return s.length <= 4 ? "****" : "****-****-" + s.slice(-3);
}

router.get("/accounts/:id", verifyJwt, (req, res) => {
  const acc = state.accounts[req.params.id];
  if (!acc) return res.status(404).json({ error: "Not Found", message: "Account not found" });
  if (!canAccessAccount(req.user, acc)) {
    logger.warn({ actorId: req.user.id, targetAccountId: acc.id }, "Blocked unauthorized account read (IDOR attempt)");
    return res.status(403).json({ error: "Forbidden", message: "You do not own this account" });
  }
  return res.json({
    account: {
      id: acc.id,
      ownerId: acc.ownerId,
      maskedAccountNumber: maskAccountNumber(acc.accountNumber),
      balance: acc.balance,
      currency: acc.currency
    }
  });
});

router.post("/transfers", verifyJwt, sensitiveActionLimiter, validateTransferPayload, (req, res) => {
  const { fromAccountId, toAccountId, amount, idempotencyKey } = req.body;
  if (idempotencyKey && state.idempotencyCache[idempotencyKey]) {
    return res.status(200).json({ idempotentReplay: true, ...state.idempotencyCache[idempotencyKey] });
  }
  const src = state.accounts[fromAccountId];
  const dst = state.accounts[toAccountId];
  if (!src || !dst) return res.status(404).json({ error: "Not Found", message: "Source or destination account not found" });
  if (!canAccessAccount(req.user, src)) {
    logger.warn({ actorId: req.user.id, fromAccountId }, "Blocked unauthorized transfer attempt");
    return res.status(403).json({ error: "Forbidden", message: "Source account does not belong to authenticated user" });
  }
  if (src.balance < amount) {
    return res.status(409).json({ error: "Conflict", message: "Insufficient balance" });
  }
  src.balance -= amount;
  dst.balance += amount;
  const result = {
    status: "completed",
    fromAccountId: src.id,
    toAccountId: dst.id,
    amount,
    remainingBalance: src.balance
  };
  if (idempotencyKey) state.idempotencyCache[idempotencyKey] = result;
  logger.info({ actorId: req.user.id, fromAccountId: src.id, toAccountId: dst.id, amount, accountNumber: src.accountNumber }, "Transfer completed");
  return res.status(201).json(result);
});

module.exports = router;
