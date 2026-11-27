const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
let mongo;
let app;
beforeAll(async () => {
  process.env.JWT_SECRET = "test_jwt_secret";
  process.env.SHARE_SECRET = "test_share_secret";
  process.env.USER_STORAGE_QUOTA = "10000000";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = require("../app");
});
afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const collection of Object.values(collections)) await collection.deleteMany({});
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
describe("File Sharing API integration tests", () => {
  test("health check returns 200", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
  test("register and login user", async () => {
    const email = "test@example.com";
    const registered = await request(app).post("/api/auth/register").send({ name: "Test User", email, password: "password123" });
    expect(registered.status).toBe(201);
    const logged = await request(app).post("/api/auth/login").send({ email, password: "password123" });
    expect(logged.status).toBe(200);
    expect(logged.body.token).toBeTruthy();
  });
  test("registration rejects short password", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "Test", email: "short@example.com", password: "123" });
    expect(res.status).toBe(400);
  });
});
