import request from "supertest";
import type { Express } from "express";

describe("EMS API", () => {
  let app: Express;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mongod: any;

  beforeAll(async () => {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    mongod = await MongoMemoryServer.create();
    process.env.MONGO_URI = mongod.getUri();
    process.env.JWT_ACCESS_SECRET = "test-access-secret-minimum-32-characters";
    process.env.JWT_REFRESH_SECRET = "test-refresh-secret-minimum-32-characters";
    process.env.CORS_ORIGIN = "http://localhost:3000";
    process.env.NODE_ENV = "test";
    const { connectDb } = await import("../config/db.js");
    await connectDb();
    const { createApp } = await import("../app.js");
    app = createApp();
  });

  afterAll(async () => {
    const mongoose = (await import("mongoose")).default;
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it("GET /api/health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
