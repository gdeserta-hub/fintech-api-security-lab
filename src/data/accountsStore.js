function createInitialState() {
  return {
    accounts: {
      "acc-101": { id: "acc-101", ownerId: "user-1", accountNumber: "1001-2233-001", balance: 5000000, currency: "IDR" },
      "acc-202": { id: "acc-202", ownerId: "user-2", accountNumber: "2002-4455-002", balance: 12000000, currency: "IDR" }
    },
    idempotencyCache: {}
  };
}
const state = createInitialState();
function resetState() {
  const fresh = createInitialState();
  state.accounts = fresh.accounts;
  state.idempotencyCache = fresh.idempotencyCache;
}
module.exports = { state, resetState };
