const express = require("express");
const jwt = require("jsonwebtoken");
const { state, recordAudit } = require("../data/accountsStore");
const router = express.Router();
const SECRET = process.env.JWT_SECRET || "dev-only-secret-change-in-env-123456";
router.post("/login", (req, res) => {
  const { userId } = req.body || {};
  const user = userId && state.users[userId];
  if (!user) return res.status(401).json({ error: "Unauthorized", message: "Invalid user credentials" });
  const token = jwt.sign({ sub: user.id, id: user.id, role: user.role }, SECRET, { algorithm: "HS256", expiresIn: "1h" });
  recordAudit("AUTH_LOGIN_SUCCESS", { actorId: user.id, role: user.role });
  return res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
});
module.exports = router;
