import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import { resetState } from "../src/data/accountsStore.js";

beforeEach(() => resetState());

describe("Fintech API Security Lab - End-to-End & Security Scenarios", () => {
  it("supports login, lists owned accounts with masking, and blocks IDOR", async () => {
    const loginRes = await request(app).post("/api/auth/login").send({ userId: "user-1" });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token;
    const listRes = await request(app).get("/api/hardened/accounts").set("Authorization", "Bearer " + token);
    expect(listRes.status).toBe(200);
    expect(listRes.body.accounts).toHaveLength(1);
    expect(listRes.body.accounts[0].maskedAccountNumber).toBe("****-****-001");
    const idorRes = await request(app).get("/api/hardened/accounts/acc-202").set("Authorization", "Bearer " + token);
    expect(idorRes.status).toBe(403);
  });

  it("handles idempotency replay vs payload conflict and exposes audit logs to auditors", async () => {
    const userLogin = await request(app).post("/api/auth/login").send({ userId: "user-1" });
    const token = userLogin.body.token;
    const first = await request(app).post("/api/hardened/transfers").set("Authorization", "Bearer " + token).send({ fromAccountId: "acc-101", toAccountId: "acc-202", amount: 250000, idempotencyKey: "idem-99" });
    expect(first.status).toBe(201);
    const replay = await request(app).post("/api/hardened/transfers").set("Authorization", "Bearer " + token).send({ fromAccountId: "acc-101", toAccountId: "acc-202", amount: 250000, idempotencyKey: "idem-99" });
    expect(replay.status).toBe(200);
    expect(replay.body.idempotentReplay).toBe(true);
    const conflict = await request(app).post("/api/hardened/transfers").set("Authorization", "Bearer " + token).send({ fromAccountId: "acc-101", toAccountId: "acc-202", amount: 900000, idempotencyKey: "idem-99" });
    expect(conflict.status).toBe(409);
    const nonAuditorLogs = await request(app).get("/api/hardened/audit-logs").set("Authorization", "Bearer " + token);
    expect(nonAuditorLogs.status).toBe(403);
    const auditorLogin = await request(app).post("/api/auth/login").send({ userId: "auditor-1" });
    const auditorLogs = await request(app).get("/api/hardened/audit-logs").set("Authorization", "Bearer " + auditorLogin.body.token);
    expect(auditorLogs.status).toBe(200);
    expect(auditorLogs.body.total).toBeGreaterThan(0);
  });

  it("rejects missing/invalid JWT and blocks transfers exceeding balance", async () => {
    const unauth = await request(app).get("/api/hardened/accounts");
    expect(unauth.status).toBe(401);
    const badToken = await request(app).get("/api/hardened/accounts").set("Authorization", "Bearer invalid.jwt.token");
    expect(badToken.status).toBe(401);
    const loginRes = await request(app).post("/api/auth/login").send({ userId: "user-1" });
    const overDraft = await request(app).post("/api/hardened/transfers").set("Authorization", "Bearer " + loginRes.body.token).send({ fromAccountId: "acc-101", toAccountId: "acc-202", amount: 99999999 });
    expect(overDraft.status).toBe(409);
  });
});
