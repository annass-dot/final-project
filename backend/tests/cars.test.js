const { app, request, setupDatabase, createUser, createCar, carData } = require("./helpers");
const Car = require("../models/car-model");
const User = require("../models/user-model");
const Report = require("../models/report-model");

setupDatabase();

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64"
);

describe("Cars API", () => {
  it("creates a listing as pending, with uploaded images and the owner set from the token", async () => {
    const seller = await createUser("user");
    const req = request(app).post("/api/v1/cars").set(seller.auth);
    Object.entries(carData({ status: "active", owner: "someone-else" })).forEach(([k, v]) => req.field(k, String(v)));
    const res = await req.attach("images", PNG, { filename: "car.png", contentType: "image/png" });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("pending"); // cannot self-publish
    expect(res.body.data.owner).toBe(seller.user._id.toString());
    expect(res.body.data.images).toHaveLength(1);
  });

  it("validates input and returns field-level errors (422)", async () => {
    const seller = await createUser("user");
    const res = await request(app).post("/api/v1/cars").set(seller.auth).send({ title: "x", year: 1900, price: -5 });
    expect(res.status).toBe(422);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(["title", "year", "price", "brand", "city"]));
  });

  it("rejects non-image uploads", async () => {
    const seller = await createUser("user");
    const res = await request(app)
      .post("/api/v1/cars")
      .set(seller.auth)
      .attach("images", Buffer.from("MZ fake exe"), { filename: "virus.exe", contentType: "application/octet-stream" });
    expect(res.status).toBe(400);
  });

  it("paginates and filters on the server (brand, price range, sort)", async () => {
    const seller = await createUser("user");
    for (let i = 0; i < 12; i++) {
      await createCar(seller.user, { title: `Car ${i}`, brand: i % 2 ? "Kia" : "Toyota", price: 100000 * (i + 1) });
    }

    const page2 = await request(app).get("/api/v1/cars?limit=5&page=2").expect(200);
    expect(page2.body.data.cars).toHaveLength(5);
    expect(page2.body.data.pagination).toMatchObject({ total: 12, page: 2, totalPages: 3 });

    const filtered = await request(app).get("/api/v1/cars?brand=kia&price[gte]=500000&sort=-price").expect(200);
    const prices = filtered.body.data.cars.map((c) => c.price);
    expect(filtered.body.data.cars.every((c) => c.brand === "Kia")).toBe(true);
    expect(Math.min(...prices)).toBeGreaterThanOrEqual(500000);
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });

  it("hides pending/rejected listings from the public but shows them to moderators", async () => {
    const seller = await createUser("user");
    const mod = await createUser("moderator");
    await createCar(seller.user, { title: "Live", status: "active" });
    const hidden = await createCar(seller.user, { title: "Waiting", status: "pending" });

    const pub = await request(app).get("/api/v1/cars?status=pending").expect(200);
    expect(pub.body.data.cars.map((c) => c.title)).not.toContain("Waiting");
    await request(app).get(`/api/v1/cars/${hidden._id}`).expect(404);

    const staff = await request(app).get("/api/v1/cars?status=pending").set(mod.auth).expect(200);
    expect(staff.body.data.cars.map((c) => c.title)).toEqual(["Waiting"]);
  });

  it("blocks NoSQL operator injection and regex DoS in query filters", async () => {
    const seller = await createUser("user");
    await createCar(seller.user);

    const where = await request(app).get("/api/v1/cars?title[where]=sleep(1000)");
    expect(where.status).toBe(400);

    const regex = await request(app).get("/api/v1/cars?brand=(a%2B)%2B%24").expect(200);
    expect(regex.body.data.cars).toHaveLength(0); // treated as a literal string, not a regex
  });

  it("strips stored-XSS payloads from text fields", async () => {
    const seller = await createUser("user");
    const res = await request(app)
      .post("/api/v1/cars")
      .set(seller.auth)
      .send(carData({ description: 'Nice car<script>alert("x")</script><img src=x onerror=alert(1)>' }))
      .expect(201);
    expect(res.body.data.description).toBe("Nice car");
  });

  it("deleting a car cascades to reports and favourites", async () => {
    const seller = await createUser("user");
    const buyer = await createUser("user");
    const car = await createCar(seller.user);
    await Report.create({ car: car._id, reportedBy: buyer.user._id, reason: "Suspicious listing price" });
    await User.updateOne({ _id: buyer.user._id }, { $push: { favoriteCars: car._id } });

    await request(app).delete(`/api/v1/cars/${car._id}`).set(seller.auth).expect(200);

    expect(await Car.countDocuments()).toBe(0);
    expect(await Report.countDocuments()).toBe(0);
    expect((await User.findById(buyer.user._id)).favoriteCars).toHaveLength(0);
  });

  it("returns 422 for malformed ids and 404 for missing cars", async () => {
    await request(app).get("/api/v1/cars/not-an-id").expect(422);
    await request(app).get("/api/v1/cars/665f1c2a9b1e8a3d4c5b6a71").expect(404);
  });
});
