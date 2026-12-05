/**
 * Seeds realistic demo data.
 *
 *   npm run seed              (refuses to run when NODE_ENV=production)
 *   npm run seed -- --force   (required to seed a production database)
 *
 * Demo credentials (documented in README.md):
 *   admin@siarhub.com     / Admin@12345
 *   moderator@siarhub.com / Moder@12345
 *   user@siarhub.com      / User@12345   (user 1: buys and sells)
 *   buyer@siarhub.com     / Buyer@12345  (user 2: buys and sells)
 */
require("dotenv").config();
const mongoose = require("mongoose");

const User = require("../models/user-model");
const Car = require("../models/car-model");
const Report = require("../models/report-model");
const Review = require("../models/review-model");
const Conversation = require("../models/conversation-model");
const Message = require("../models/message-model");
const Notification = require("../models/notification-model");
const AuditLog = require("../models/audit-log-model");
const RefreshToken = require("../models/refresh-token-model");

// deterministic pseudo-random generator so every seed run produces the same data
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (min, max) => Math.floor(min + rand() * (max - min + 1));

const DEMO_USERS = [
  { firstName: "Amira", lastName: "Hassan", email: "admin@siarhub.com", password: "Admin@12345", role: "admin", phone: "01000000001" },
  { firstName: "Omar", lastName: "Fathy", email: "moderator@siarhub.com", password: "Moder@12345", role: "moderator", phone: "01000000002" },
  { firstName: "Youssef", lastName: "Mahmoud", email: "user@siarhub.com", password: "User@12345", role: "user", phone: "01000000003" },
  { firstName: "Mariam", lastName: "Adel", email: "buyer@siarhub.com", password: "Buyer@12345", role: "user", phone: "01000000004" },
];

const FIRST = ["Ahmed", "Mohamed", "Mona", "Sara", "Karim", "Nour", "Hana", "Tarek", "Laila", "Mostafa", "Salma", "Ali"];
const LAST = ["Ibrahim", "Ali", "Saeed", "Mansour", "Kamel", "Ezzat", "Nabil", "Farouk", "Adel", "Shawky", "Ramadan", "Zaki"];

// [brand, model, category, base price EGP]
const CATALOG = [
  ["Toyota", "Corolla", "sedan", 1150000],
  ["Toyota", "Fortuner", "suv", 2600000],
  ["Hyundai", "Elantra", "sedan", 1050000],
  ["Hyundai", "Tucson", "suv", 1750000],
  ["Kia", "Cerato", "sedan", 1000000],
  ["Kia", "Sportage", "suv", 1800000],
  ["Nissan", "Sunny", "sedan", 720000],
  ["Nissan", "Qashqai", "suv", 1500000],
  ["Mercedes-Benz", "C200", "sedan", 3200000],
  ["Mercedes-Benz", "GLC 300", "suv", 4800000],
  ["BMW", "320i", "sedan", 3000000],
  ["BMW", "X5", "suv", 6500000],
  ["Chevrolet", "Optra", "sedan", 650000],
  ["Renault", "Logan", "sedan", 600000],
  ["Peugeot", "3008", "suv", 1900000],
  ["Volkswagen", "Golf", "hatchback", 1400000],
  ["Mitsubishi", "L200", "truck", 1350000],
  ["Ford", "Mustang", "coupe", 4200000],
  ["MINI", "Cooper Convertible", "convertible", 2400000],
  ["Honda", "CBR500R", "motorcycle", 450000],
];
const COLORS = ["White", "Black", "Silver", "Grey", "Red", "Blue", "Beige", "Navy"];
const CITIES = Car.CITIES.filter((c) => c !== "Other");
const DESCRIPTIONS = [
  "Single owner, full service history at the authorised dealer. No accidents.",
  "Excellent condition, new tyres, recently serviced. Highway mileage only.",
  "Original paint, all maintenance receipts available. Price slightly negotiable.",
  "Imported, fully loaded: sunroof, leather seats, reverse camera, cruise control.",
  "Family car, very clean interior, garage kept. Licence valid for two years.",
];
const REPORT_REASONS = [
  "The price looks unrealistically low, this might be a scam.",
  "Photos do not match the car described in the listing.",
  "Seller asked me to pay a deposit before viewing the car.",
  "This car is listed twice with different mileage values.",
];

const monthsAgo = (n) => {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  d.setDate(between(1, 27));
  d.setHours(between(8, 21), between(0, 59));
  return d;
};

const run = async () => {
  if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
    console.error("Refusing to seed a production database without --force");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI, { dbName: process.env.DB_NAME });
  console.log("Connected, clearing collections...");
  await Promise.all(
    [User, Car, Report, Review, Conversation, Message, Notification, AuditLog, RefreshToken].map((M) => M.deleteMany({}))
  );

  // ---- users (created one by one so the bcrypt pre-save hook runs) ----
  const users = [];
  for (const u of DEMO_USERS) users.push(await User.create(u));
  for (let i = 0; i < 12; i++) {
    const firstName = FIRST[i];
    const lastName = pick(LAST);
    users.push(
      await User.create({
        firstName,
        lastName,
        email: `${firstName}.${lastName}${i}@example.com`.toLowerCase(),
        password: "Password123",
        phone: `010${between(10000000, 99999999)}`,
        role: i === 0 ? "moderator" : "user",
      })
    );
  }
  // two normal demo accounts; each one sells cars AND is a buyer of the other's cars
  const [admin, moderator, demoUser, demoBuyer] = users;
  const demoPair = [demoUser, demoBuyer];
  const sellers = users.filter((u) => u.role === "user");
  console.log(`Created ${users.length} users`);

  // ---- cars spread over the last 6 months ----
  const carDocs = [];
  for (let i = 0; i < 64; i++) {
    const [brand, model, category, base] = pick(CATALOG);
    const year = between(2012, new Date().getFullYear());
    const age = new Date().getFullYear() - year;
    const condition = age === 0 ? "new" : age < 3 && rand() > 0.5 ? "certified-pre-owned" : "used";
    const roll = rand();
    // each demo account gets 4 listings covering every state a reviewer may want to see
    const status =
      i < 8
        ? ["active", "active", "pending", "sold"][i % 4]
        : roll < 0.55
          ? "active"
          : roll < 0.75
            ? "sold"
            : roll < 0.9
              ? "pending"
              : "rejected";
    carDocs.push({
      title: `${brand} ${model} ${year} - ${condition === "new" ? "Zero km" : "Well maintained"}`,
      owner: (i < 4 ? demoUser : i < 8 ? demoBuyer : pick(sellers))._id,
      brand,
      model,
      year,
      category,
      condition,
      fuelType: category === "motorcycle" ? "petrol" : pick(["petrol", "petrol", "petrol", "diesel", "hybrid", "electric"]),
      transmission: pick(["automatic", "automatic", "manual"]),
      mileage: condition === "new" ? 0 : between(5, 25) * 1000 * Math.max(1, age),
      description: pick(DESCRIPTIONS),
      price: Math.round((base * (1 - age * 0.06) * (0.9 + rand() * 0.2)) / 5000) * 5000,
      color: pick(COLORS),
      city: pick(CITIES),
      status,
      rejectionReason: status === "rejected" ? "Photos missing or misleading" : undefined,
      moderatedBy: status !== "pending" ? moderator._id : undefined,
      views: between(10, 900),
      inquiries: between(0, 40),
    });
  }
  const cars = await Car.insertMany(carDocs);

  // back-date timestamps so dashboard charts show a realistic trend
  // (raw driver call: Mongoose treats createdAt as immutable)
  await Car.collection.bulkWrite(
    cars.map((car, i) => {
      const createdAt = monthsAgo(i % 6);
      const set = { createdAt, updatedAt: createdAt };
      if (car.moderatedBy) set.moderatedAt = createdAt;
      if (car.status === "sold") set.soldAt = i % 9 === 0 ? new Date() : new Date(createdAt.getTime() + 5 * 864e5);
      return { updateOne: { filter: { _id: car._id }, update: { $set: set } } };
    })
  );
  console.log(`Created ${cars.length} cars`);

  const published = cars.filter((c) => ["active", "sold"].includes(c.status));

  // ---- favourites (many-to-many) ----
  for (const u of sellers) {
    u.favoriteCars = [...new Set(Array.from({ length: between(1, 5) }, () => pick(published)._id.toString()))];
    await u.save();
  }

  // ---- conversations, messages, reviews ----
  let convCount = 0;
  for (const car of published.slice(0, 14)) {
    // the two demo accounts ask about each other's cars: each is a seller in some chats
    // and a buyer in others
    const pairOwner = demoPair.find((u) => car.owner.equals(u._id));
    const buyer = pairOwner
      ? demoPair.find((u) => u !== pairOwner)
      : pick(sellers.filter((s) => !s._id.equals(car.owner)));
    const conv = await Conversation.create({ car: car._id, buyer: buyer._id, seller: car.owner, participants: [buyer._id, car.owner] });
    const lines = [
      [buyer._id, `Hi, is the ${car.brand} ${car.model} still available?`],
      [car.owner, "Yes it is. Would you like to see it this week?"],
      [buyer._id, "Great, is the price negotiable?"],
      [car.owner, "A little, for a serious buyer. Call me to arrange a viewing."],
    ];
    let last;
    for (const [sender, body] of lines) {
      last = await Message.create({ conversation: conv._id, sender, body, readBy: [sender] });
    }
    conv.lastMessage = { body: last.body, sender: last.sender, at: last.createdAt };
    await conv.save();
    convCount++;

    if (rand() > 0.3) {
      await Review.create({
        seller: car.owner,
        reviewer: buyer._id,
        car: car._id,
        rating: between(3, 5),
        comment: pick(["Honest seller, car exactly as described.", "Smooth deal, recommended.", "Responsive and friendly."]),
      });
    }
  }
  console.log(`Created ${convCount} conversations with messages`);

  // ---- reports ----
  for (let i = 0; i < 6; i++) {
    const car = published[(i + 20) % published.length];
    const reporter = pick(sellers.filter((s) => !s._id.equals(car.owner)));
    await Report.create({
      car: car._id,
      reportedBy: reporter._id,
      reason: pick(REPORT_REASONS),
      status: i < 4 ? "pending" : "resolved",
      resolvedBy: i < 4 ? undefined : moderator._id,
      resolvedAt: i < 4 ? undefined : new Date(),
    }).catch(() => {});
  }

  // ---- notifications & audit trail ----
  await Notification.insertMany([
    { user: demoUser._id, type: "listing-approved", title: "Your listing is live", body: "Your car was approved by a moderator.", link: "/dashboard" },
    { user: demoUser._id, type: "new-message", title: "New message", body: "Hi, is the car still available?", link: "/dashboard/messages" },
    { user: demoUser._id, type: "system", title: "Welcome to SiarHub", body: "Complete your profile to build trust with buyers.", link: "/dashboard/profile", read: true },
  ]);
  await AuditLog.insertMany(
    cars
      .filter((c) => c.moderatedBy)
      .slice(0, 15)
      .map((c) => ({ actor: moderator._id, action: `car.status.${c.status}`, targetType: "Car", targetId: c._id }))
      .concat([{ actor: admin._id, action: "user.role", targetType: "User", targetId: users[3]._id, meta: { from: "user", to: "moderator" } }])
  );

  console.log("\nSeed complete. Demo accounts:");
  DEMO_USERS.forEach((u) => console.log(`  ${u.role.padEnd(9)} ${u.email} / ${u.password}`));
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error("Seed failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});
