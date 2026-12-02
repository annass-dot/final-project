const { app, request, setupDatabase, createUser } = require("./helpers");
const User = require("../models/user-model");
const RefreshToken = require("../models/refresh-token-model");

setupDatabase();

const signupBody = {
  firstName: "Sara",
  lastName: "Ali",
  email: "sara@test.com",
  password: "Password123",
};

const cookieValue = (res) => res.headers["set-cookie"].find((c) => c.startsWith("refreshToken=")).split(";")[0];

describe("Authentication", () => {
  it("registers a user, hashes the password with bcrypt and never returns it", async () => {
    const res = await request(app).post("/api/v1/auth/signup").send(signupBody);

    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.user.role).toBe("user");

    const stored = await User.findOne({ email: "sara@test.com" }).select("+password");
    expect(stored.password).toMatch(/^\$2[aby]\$12\$/);
  });

  it("ignores a role sent in the signup body (no privilege escalation)", async () => {
    const res = await request(app).post("/api/v1/auth/signup").send({ ...signupBody, role: "admin" });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe("user");
  });

  it("rejects duplicate e-mails with 409 and weak passwords with 422", async () => {
    await request(app).post("/api/v1/auth/signup").send(signupBody);
    const dup = await request(app).post("/api/v1/auth/signup").send(signupBody);
    expect(dup.status).toBe(409);

    const weak = await request(app).post("/api/v1/auth/signup").send({ ...signupBody, email: "x@test.com", password: "short" });
    expect(weak.status).toBe(422);
    expect(weak.body.errors.some((e) => e.field === "password")).toBe(true);
  });

  it("signs in with valid credentials and sets an HTTP-only refresh cookie", async () => {
    await request(app).post("/api/v1/auth/signup").send(signupBody);
    const res = await request(app).post("/api/v1/auth/signin").send({ email: signupBody.email, password: signupBody.password });

    expect(res.status).toBe(200);
    const cookie = res.headers["set-cookie"].find((c) => c.startsWith("refreshToken="));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
  });

  it("returns 401 for a wrong password and blocks NoSQL injection in the login body", async () => {
    await request(app).post("/api/v1/auth/signup").send(signupBody);
    const wrong = await request(app).post("/api/v1/auth/signin").send({ email: signupBody.email, password: "WrongPass1" });
    expect(wrong.status).toBe(401);

    const injection = await request(app).post("/api/v1/auth/signin").send({ email: { $ne: null }, password: { $ne: null } });
    expect([401, 422]).toContain(injection.status);
    expect(injection.body.data).toBeNull();
  });

  it("rotates refresh tokens and revokes the whole family when an old token is reused", async () => {
    const signup = await request(app).post("/api/v1/auth/signup").send(signupBody);
    const first = cookieValue(signup);

    const rotated = await request(app).post("/api/v1/auth/refresh").set("Cookie", first);
    expect(rotated.status).toBe(200);
    expect(rotated.body.data.accessToken).toBeDefined();
    const second = cookieValue(rotated);
    expect(second).not.toBe(first);

    // replaying the first (already rotated) token is detected as theft
    const replay = await request(app).post("/api/v1/auth/refresh").set("Cookie", first);
    expect(replay.status).toBe(401);

    // ...and the legitimate newer token is now revoked as well
    const afterTheft = await request(app).post("/api/v1/auth/refresh").set("Cookie", second);
    expect(afterTheft.status).toBe(401);
    expect(await RefreshToken.countDocuments({ revokedAt: null })).toBe(0);
  });

  it("logout revokes the refresh token", async () => {
    const signup = await request(app).post("/api/v1/auth/signup").send(signupBody);
    const cookie = cookieValue(signup);
    await request(app).post("/api/v1/auth/logout").set("Cookie", cookie).expect(200);
    const res = await request(app).post("/api/v1/auth/refresh").set("Cookie", cookie);
    expect(res.status).toBe(401);
  });

  it("blocks suspended accounts from signing in", async () => {
    await createUser("user", { email: "banned@test.com", isActive: false });
    const res = await request(app).post("/api/v1/auth/signin").send({ email: "banned@test.com", password: "Password123" });
    expect(res.status).toBe(403);
  });

  it("rejects protected requests without or with a forged token", async () => {
    await request(app).get("/api/v1/users/me").expect(401);
    await request(app).get("/api/v1/users/me").set("Authorization", "Bearer not.a.jwt").expect(401);
  });
});
