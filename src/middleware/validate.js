const ALLOWED = new Set(["fromAccountId", "toAccountId", "amount", "idempotencyKey"]);

function validateTransferPayload(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Bad Request", message: "Request body must be a JSON object" });
  }
  const unknown = Object.keys(body).filter((k) => !ALLOWED.has(k));
  if (unknown.length > 0) {
    return res.status(400).json({ error: "Bad Request", message: "Unexpected fields: " + unknown.join(", ") });
  }
  const { fromAccountId, toAccountId, amount, idempotencyKey } = body;
  if (!fromAccountId || !toAccountId || String(fromAccountId) === String(toAccountId)) {
    return res.status(400).json({ error: "Bad Request", message: "Valid distinct fromAccountId and toAccountId are required" });
  }
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: "Bad Request", message: "Amount must be a positive number" });
  }
  if (idempotencyKey !== undefined && (typeof idempotencyKey !== "string" || idempotencyKey.trim().length < 6)) {
    return res.status(400).json({ error: "Bad Request", message: "idempotencyKey must be at least 6 characters" });
  }
  return next();
}

module.exports = { validateTransferPayload };
