const jwt = require("jsonwebtoken");
const logger = require("../utils/logger");

function getJwtSecret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
    logger.warn("JWT_SECRET is missing or short; set a strong secret in .env");
  }
  return process.env.JWT_SECRET || "dev-only-secret-change-in-env-123456";
}

function verifyJwt(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Unauthorized", message: "Missing or malformed Bearer token" });
  }
  try {
    const payload = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
    if (!payload || !payload.sub || !payload.role) {
      return res.status(401).json({ error: "Unauthorized", message: "Invalid token claims" });
    }
    req.user = { id: String(payload.sub), role: String(payload.role) };
    return next();
  } catch (err) {
    logger.warn({ errName: err.name }, "JWT verification failed");
    return res.status(401).json({ error: "Unauthorized", message: "Invalid or expired token" });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden", message: "Insufficient role privileges" });
    }
    return next();
  };
}

function canAccessAccount(user, account) {
  if (!user || !account) return false;
  if (user.role === "auditor" || user.role === "admin") return true;
  return String(account.ownerId) === String(user.id);
}

module.exports = { getJwtSecret, verifyJwt, requireRole, canAccessAccount };
