const { app, request, setupDatabase, createUser, createCar } = require("./helpers");
const Notification = require("../models/notification-model");
const AuditLog = require("../models/audit-log-model");

setupDatabase();

describe("Role-based access control (user / moderator / admin)", () => {
  it("only admins can list users", async () => {
    const user = await createUser("user");
    const mod = await createUser("moderator");
    const admin = await createUser("admin");

    await request(app).get("/api/v1/users").set(user.auth).expect(403);
    await request(app).get("/api/v1/users").set(mod.auth).expect(403);

    const res = await request(app).get("/api/v1/users").set(admin.auth).expect(200);
    expect(res.body.data.users).toHaveLength(3);
    expect(res.body.data.pagination.total).toBe(3);
  });

  it("moderators can open the moderation queue and stats; users cannot", async () => {
    const user = await createUser("user");
    const mod = await createUser("moderator");

    await request(app).get("/api/v1/reports").set(user.auth).expect(403);
    await request(app).get("/api/v1/reports").set(mod.auth).expect(200);
    await request(app).get("/api/v1/admin/stats").set(user.auth).expect(403);
    await request(app).get("/api/v1/admin/stats").set(mod.auth).expect(200);
    // admin-only tools stay closed to moderators
    await request(app).get("/api/v1/admin/audit-logs").set(mod.auth).expect(403);
  });

  it("a moderator approves a pending listing: owner is notified and the action is audited", async () => {
    const seller = await createUser("user");
    const mod = await createUser("moderator");
    const car = await createCar(seller.user, { status: "pending" });

    const res = await request(app)
      .patch(`/api/v1/cars/${car._id}/status`)
      .set(mod.auth)
      .send({ status: "active" })
      .expect(200);

    expect(res.body.data.status).toBe("active");
    expect(await Notification.countDocuments({ user: seller.user._id, type: "listing-approved" })).toBe(1);
    expect(await AuditLog.countDocuments({ action: "car.status.active" })).toBe(1);
  });

  it("an owner cannot approve their own listing but can mark an active one as sold", async () => {
    const seller = await createUser("user");
    const pending = await createCar(seller.user, { status: "pending", title: "Pending car" });
    const active = await createCar(seller.user, { status: "active", title: "Active car" });

    await request(app).patch(`/api/v1/cars/${pending._id}/status`).set(seller.auth).send({ status: "active" }).expect(403);
    const sold = await request(app).patch(`/api/v1/cars/${active._id}/status`).set(seller.auth).send({ status: "sold" }).expect(200);
    expect(sold.body.data.soldAt).toBeDefined();
  });

  it("users cannot edit or delete other people's listings", async () => {
    const owner = await createUser("user");
    const other = await createUser("user");
    const car = await createCar(owner.user);

    await request(app).patch(`/api/v1/cars/${car._id}`).set(other.auth).send({ price: 1 }).expect(403);
    await request(app).delete(`/api/v1/cars/${car._id}`).set(other.auth).expect(403);
  });

  it("admins can change roles; the change is audited and admins cannot demote themselves", async () => {
    const admin = await createUser("admin");
    const user = await createUser("user");

    const res = await request(app).patch(`/api/v1/users/${user.user._id}/role`).set(admin.auth).send({ role: "moderator" }).expect(200);
    expect(res.body.data.role).toBe("moderator");
    expect(await AuditLog.countDocuments({ action: "user.role" })).toBe(1);

    await request(app).patch(`/api/v1/users/${admin.user._id}/role`).set(admin.auth).send({ role: "user" }).expect(400);
    await request(app).patch(`/api/v1/users/${user.user._id}/role`).set(admin.auth).send({ role: "superuser" }).expect(422);
  });
});
