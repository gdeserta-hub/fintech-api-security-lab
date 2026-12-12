function createInitialState() {
  return {
    users: {
      "user-1": { id: "user-1", name: "Nasabah Satu", role: "customer" },
      "user-2": { id: "user-2", name: "Nasabah Dua", role: "customer" },
      "auditor-1": { id: "auditor-1", name: "Security Auditor", role: "auditor" }
    },
    accounts: {
      "acc-101": { id: "acc-101", ownerId: "user-1", accountNumber: "1001-2233-001", balance: 5000000, currency: "IDR" },
      "acc-202": { id: "acc-202", ownerId: "user-2", accountNumber: "2002-4455-002", balance: 12000000, currency: "IDR" }
    },
    idempotencyCache: {},
    auditLogs: []
  };
}
const state = createInitialState();
function recordAudit(event, detail) {
  state.auditLogs.push({ timestamp: new Date().toISOString(), event, ...detail });
}
function resetState() {
  const fresh = createInitialState();
  state.users = fresh.users;
  state.accounts = fresh.accounts;
  state.idempotencyCache = fresh.idempotencyCache;
  state.auditLogs = fresh.auditLogs;
}
module.exports = { state, recordAudit, resetState };
