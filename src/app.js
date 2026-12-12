const express = require("express");
const helmet = require("helmet");
const logger = require("./utils/logger");
const authRoutes = require("./routes/auth");
const vulnerableAccounts = require("./routes/vulnerable/accounts");
const hardenedAccounts = require("./routes/hardened/accounts");

const app = express();
app.use(helmet());
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/vulnerable", vulnerableAccounts);
app.use("/api/hardened", hardenedAccounts);

app.use((err, _req, res, _next) => {
  logger.error({ errName: err.name, message: err.message }, "Unhandled application error");
  return res.status(500).json({ error: "Internal Server Error", message: "Unexpected server error" });
});

module.exports = app;
