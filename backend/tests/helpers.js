const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { createApp } = require("../app");
const User = require("../models/user-model");
const Car = require("../models/car-model");
const { signAccessToken } = require("../utils/tokens");

let mongo;
const app = createApp();

/** Spins up an in-memory MongoDB for one test file. */
const setupDatabase = () => {
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    // The MongoDB 7 driver loads `os` with a dynamic import(), which Jest's CommonJS
    // sandbox cannot run, so hand it the module directly.
    await mongoose.connect(mongo.getUri(), { dbName: "siarhub-test", runtimeAdapters: { os: require("os") } });
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  });

  afterEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongo) await mongo.stop();
  });
};

let counter = 0;

/** Creates a user with the given role and returns it with a valid access token. */
const createUser = async (role = "user", overrides = {}) => {
  counter += 1;
  const user = await User.create({
    firstName: "Test",
    lastName: role.charAt(0).toUpperCase() + role.slice(1),
    email: `${role}${counter}@test.com`,
    password: "Password123",
    role,
    ...overrides,
  });
  return { user, token: signAccessToken(user), auth: { Authorization: `Bearer ${signAccessToken(user)}` } };
};

const carData = (overrides = {}) => ({
  title: "Toyota Corolla 2020 clean",
  brand: "Toyota",
  model: "Corolla",
  year: 2020,
  price: 950000,
  condition: "used",
  city: "Cairo",
  category: "sedan",
  ...overrides,
});

const createCar = (owner, overrides = {}) => Car.create({ ...carData(overrides), owner: owner._id, status: "active", ...overrides });

module.exports = { app, request, setupDatabase, createUser, createCar, carData };
