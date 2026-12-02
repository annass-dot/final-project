const { app, request, setupDatabase } = require("./helpers");

setupDatabase();

describe("Health & platform", () => {
  it("GET /api/health reports the API and database as healthy", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.checks.database.status).toBe("connected");
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.status).toBe("fail");
  });

  it("sets security headers and a strict CORS policy", async () => {
    const allowed = await request(app).get("/api/health").set("Origin", "http://localhost:4200");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:4200");
    expect(allowed.headers["x-content-type-options"]).toBe("nosniff");

    const blocked = await request(app).get("/api/health").set("Origin", "https://evil.example.com");
    expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("serves the OpenAPI specification", async () => {
    const res = await request(app).get("/api/v1/docs.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(Object.keys(res.body.paths)).toContain("/cars");
  });
});
