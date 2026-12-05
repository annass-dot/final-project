const { app, request, setupDatabase, createUser, createCar } = require("./helpers");
const Notification = require("../models/notification-model");
const { renderReport } = require("../jobs/handlers");

setupDatabase();

describe("Advanced workflows", () => {
  it("buyer starts a chat, messages are stored and the seller is notified", async () => {
    const seller = await createUser("user");
    const buyer = await createUser("user");
    const car = await createCar(seller.user);

    const conv = await request(app).post("/api/v1/conversations").set(buyer.auth).send({ carId: car._id }).expect(201);
    // starting again returns the same thread
    const again = await request(app).post("/api/v1/conversations").set(buyer.auth).send({ carId: car._id }).expect(200);
    expect(again.body.data._id).toBe(conv.body.data._id);

    await request(app)
      .post(`/api/v1/conversations/${conv.body.data._id}/messages`)
      .set(buyer.auth)
      .send({ body: "Is it still available?" })
      .expect(201);

    const inbox = await request(app).get("/api/v1/conversations").set(seller.auth).expect(200);
    expect(inbox.body.data[0].unread).toBe(1);
    expect(inbox.body.data[0].lastMessage.body).toBe("Is it still available?");

    const notes = await request(app).get("/api/v1/notifications").set(seller.auth).expect(200);
    expect(notes.body.data.unread).toBe(1);
    expect(notes.body.data.notifications[0].type).toBe("new-message");
  });

  it("outsiders cannot read a conversation they are not part of", async () => {
    const seller = await createUser("user");
    const buyer = await createUser("user");
    const stranger = await createUser("user");
    const car = await createCar(seller.user);
    const conv = await request(app).post("/api/v1/conversations").set(buyer.auth).send({ carId: car._id });

    await request(app).get(`/api/v1/conversations/${conv.body.data._id}/messages`).set(stranger.auth).expect(404);
  });

  it("reviews require prior contact and update the seller rating", async () => {
    const seller = await createUser("user");
    const buyer = await createUser("user");
    const car = await createCar(seller.user);

    await request(app).post("/api/v1/reviews").set(buyer.auth).send({ car: car._id, rating: 5 }).expect(403);

    await request(app).post("/api/v1/conversations").set(buyer.auth).send({ carId: car._id });
    await request(app).post("/api/v1/reviews").set(buyer.auth).send({ car: car._id, rating: 4, comment: "Honest" }).expect(201);
    await request(app).post("/api/v1/reviews").set(buyer.auth).send({ car: car._id, rating: 1 }).expect(409);

    const res = await request(app).get(`/api/v1/users/${seller.user._id}/reviews`).expect(200);
    expect(res.body.data.summary).toEqual({ average: 4, count: 1 });
  });

  it("report lifecycle: one report per user, moderator resolves, reporter notified", async () => {
    const seller = await createUser("user");
    const reporter = await createUser("user");
    const mod = await createUser("moderator");
    const car = await createCar(seller.user);

    const created = await request(app)
      .post("/api/v1/reports")
      .set(reporter.auth)
      .send({ car: car._id, reason: "Price is unrealistically low" })
      .expect(201);
    await request(app).post("/api/v1/reports").set(reporter.auth).send({ car: car._id, reason: "Reporting it a second time" }).expect(409);

    await request(app).patch(`/api/v1/reports/${created.body.data._id}`).set(mod.auth).send({ status: "resolved" }).expect(200);
    expect(await Notification.countDocuments({ user: reporter.user._id, type: "report-resolved" })).toBe(1);
  });

  it("dashboard statistics are aggregated on the server", async () => {
    const seller = await createUser("user");
    const admin = await createUser("admin");
    await createCar(seller.user, { title: "Kia one", brand: "Kia", status: "active", price: 100 });
    await createCar(seller.user, { title: "Kia two", brand: "Kia", status: "active", price: 300 });
    await createCar(seller.user, { title: "BMW one", brand: "BMW", status: "pending" });

    const res = await request(app).get("/api/v1/admin/stats").set(admin.auth).expect(200);
    const { kpis, listingsByBrand, listingsByStatus, listingsPerMonth } = res.body.data;
    expect(kpis).toMatchObject({ totalUsers: 2, activeListings: 2, pendingListings: 1, inventoryValue: 400 });
    expect(listingsByBrand[0]).toEqual({ label: "Kia", value: 2 });
    expect(listingsByStatus.find((s) => s.label === "pending").value).toBe(1);
    expect(listingsPerMonth).toHaveLength(6);
  });

  it("platform report is queued as a background job (202) and renders HTML", async () => {
    const admin = await createUser("admin");
    const res = await request(app).post("/api/v1/admin/reports/platform").set(admin.auth).expect(202);
    expect(res.body.data.jobId).toEqual(expect.any(Number));

    const html = renderReport({
      kpis: { totalUsers: 3, newUsersToday: 1, activeListings: 2, pendingListings: 0, soldToday: 0, pendingReports: 0, inventoryValue: 5 },
      listingsByBrand: [{ label: "Kia", value: 2 }],
    });
    expect(html).toContain("Kia: 2");
  });
});
