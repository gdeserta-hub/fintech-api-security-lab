const express = require("express");
const { state } = require("../../data/accountsStore");

const router = express.Router();

router.get("/accounts/:id", (req, res) => {
  const acc = state.accounts[req.params.id];
  if (!acc) return res.status(404).json({ error: "Not Found" });
  return res.json({ account: acc });
});

router.post("/transfers", (req, res) => {
  const { fromAccountId, toAccountId, amount } = req.body;
  const src = state.accounts[fromAccountId];
  const dst = state.accounts[toAccountId];
  if (!src || !dst) return res.status(404).json({ error: "Account not found" });
  src.balance -= amount;
  dst.balance += amount;
  return res.json({ status: "transferred", fromBalance: src.balance, toBalance: dst.balance });
});

module.exports = router;
