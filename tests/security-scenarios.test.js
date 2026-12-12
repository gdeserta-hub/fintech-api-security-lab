import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { getJwtSecret } from "../src/middleware/auth.js";
import { resetState } from "../src/data/accountsStore.js";

function makeToken(sub, role = "customer") {
  return jwt.sign({ sub, role }, getJwtSecret(), { algorithm: "HS256", expiresIn: "1h" });
}

beforeEach(() => { resetState(); });

describe("Fintech API Security Lab - Vulnerable vs Hardened", () => {
  it("exposes IDOR on vulnerable endpoint vs blocks cross-user read on hardened endpoint", async () => {
    const vulnRes = await request(app).get("/api/vulnerable/accounts/acc-202");
    expect(vulnRes.status).toBe(200);
    expect(vulnRes.body.account.accountNumber).toBe("2002-4455-002");

    const user1Token = makeToken("user-1", "customer");
    const hardRes = await request(app).get("/api/hardened/accounts/acc-202").set("Authorization", "Bearer " + user1Token);
    expect(hardRes.status).toBe(403);
  });

  it("masks account number for authorized owner and blocks unauthorized transfer", async () => {
    const user1Token = makeToken("user-1", "customer");
    const ownRes = await request(app).get("/api/hardened/accounts/acc-101").set("Authorization", "Bearer " + user1Token);
    expect(ownRes.status).toBe(200);
    expect(ownRes.body.account.maskedAccountNumber).toBe("****-****-001");

    const badTransfer = await request(app).post("/api/hardened/transfers").set("Authorization", "Bearer " + user1Token).send({ fromAccountId: "acc-202", toAccountId: "acc-101", amount: 500000 });
    expect(badTransfer.status).toBe(403);
  });

  it("enforces payload validation and idempotency on legitimate transfers", async () => {
    const user1Token = makeToken("user-1", "customer");
    const extraFieldRes = await request(app).post("/api/hardened/transfers").set("Authorization", "Bearer " + user1Token).send({ fromAccountId: "acc-101", toAccountId: "acc-202", amount: 100000, isAdmin: true });
    expect(extraFieldRes.status).toBe(400);

    const payload = { fromAccountId: "acc-101", toAccountId: "acc-202", amount: 250000, idempotencyKey: "tx-idem-001" };
    const first = await request(app).post("/api/hardened/transfers").set("Authorization", "Bearer " + user1Token).send(payload);
    const second = await request(app).post("/api/hardened/transfers").set("Authorization", "Bearer " + user1Token).send(payload);
    expect(first.status).toBe(201);
    expect(second.status).toBe(200);
    expect(second.body.idempotentReplay).toBe(true);
    expect(second.body.remainingBalance).toBe(4750000);
  });
});
