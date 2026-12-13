/**
 * Seeds realistic demo data.
 *
 *   npm run seed              (refuses to run when NODE_ENV=production)
 *   npm run seed -- --force   (required to seed a production database)
 *
 * Demo credentials (documented in README.md):
 *   admin@siarhub.com     / Admin@12345
 *   moderator@siarhub.com / Moder@12345
 *   user@siarhub.com      / User@12345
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
  { firstName: "Salma", lastName: "Nabil", email: "salma.nabil10@example.com", password: "Password123", role: "user", phone: "01000000004" },
];

// Demo listings are split between the two demo seller accounts so every ad
// belongs to an account the presenters can sign in to.
const CAR_COUNT = 20;

// One freely-licensed (Wikimedia Commons) photo per catalogue model, so every
// seeded listing has an image even without Cloudinary credentials.
const WIKI = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
const CAR_IMAGES = {
  "Toyota|Corolla": WIKI + "f/fe/Toyota_Corolla_Hybrid_%28E210%29_IMG_4338.jpg/1280px-Toyota_Corolla_Hybrid_%28E210%29_IMG_4338.jpg",
  "Toyota|Fortuner": WIKI + "6/66/2015_Toyota_Fortuner_%28New_Zealand%29.jpg/1280px-2015_Toyota_Fortuner_%28New_Zealand%29.jpg",
  "Hyundai|Elantra": WIKI + "a/a4/2023_Hyundai_Elantra_Limited_in_Silver%2C_front_left%2C_04-04-2026.jpg/1280px-2023_Hyundai_Elantra_Limited_in_Silver%2C_front_left%2C_04-04-2026.jpg",
  "Hyundai|Tucson": WIKI + "6/61/Hyundai_Tucson_1.6_T-GDI_PHEV_Prime_%28IV%29_%E2%80%93_f_05072025.jpg/1280px-Hyundai_Tucson_1.6_T-GDI_PHEV_Prime_%28IV%29_%E2%80%93_f_05072025.jpg",
  "Kia|Cerato": WIKI + "a/a8/2019_Kia_Cerato_S_hatchback_front.jpg/1280px-2019_Kia_Cerato_S_hatchback_front.jpg",
  "Kia|Sportage": WIKI + "5/5d/2025_Kia_Sportage_S_front_only.jpg/1280px-2025_Kia_Sportage_S_front_only.jpg",
  "Nissan|Sunny": WIKI + "c/c5/NISSAN_Sunny_B13.jpg/1280px-NISSAN_Sunny_B13.jpg",
  "Nissan|Qashqai": WIKI + "d/dc/2024_Nissan_Qashqai_e-Power_IMG_2187.jpg/1280px-2024_Nissan_Qashqai_e-Power_IMG_2187.jpg",
  "Mercedes-Benz|C200": WIKI + "b/be/Mercedes-Benz_W206_IMG_6380.jpg/1280px-Mercedes-Benz_W206_IMG_6380.jpg",
  "Mercedes-Benz|GLC 300": WIKI + "2/2c/Mercedes-Benz_X254_1X7A6343.jpg/1280px-Mercedes-Benz_X254_1X7A6343.jpg",
  "BMW|320i": WIKI + "9/91/BMW_G20_%282022%29_IMG_7316_%282%29.jpg/1280px-BMW_G20_%282022%29_IMG_7316_%282%29.jpg",
  "BMW|X5": WIKI + "f/f1/2019_BMW_X5_M50d_Automatic_3.0.jpg/1280px-2019_BMW_X5_M50d_Automatic_3.0.jpg",
  "Chevrolet|Optra": WIKI + "b/bb/2005_Chevrolet_Optra_LS_Sedan_in_Melange_Beige%2C_Front_Right%2C_10-31-2022.jpg/1280px-2005_Chevrolet_Optra_LS_Sedan_in_Melange_Beige%2C_Front_Right%2C_10-31-2022.jpg",
  "Renault|Logan": WIKI + "d/d4/Dacia_Logan_2023_Front_2_%28cropped%29.jpg/1280px-Dacia_Logan_2023_Front_2_%28cropped%29.jpg",
  "Peugeot|3008": WIKI + "2/2e/Peugeot_e-3008_Automesse_Ludwigsburg_2024_IMG_1360.jpg/1280px-Peugeot_e-3008_Automesse_Ludwigsburg_2024_IMG_1360.jpg",
  "Volkswagen|Golf": WIKI + "8/8a/2020_Volkswagen_Golf_Style_1.5_Front.jpg/1280px-2020_Volkswagen_Golf_Style_1.5_Front.jpg",
  "Mitsubishi|L200": WIKI + "2/27/Mitsubishi_Triton_LC_2.4_GLS_2WD_Blade_Silver_Metallic_%28cropped%29.jpg/1280px-Mitsubishi_Triton_LC_2.4_GLS_2WD_Blade_Silver_Metallic_%28cropped%29.jpg",
  "Ford|Mustang": WIKI + "9/9c/Ford_Mustang_VII_GT_Rutesheimer_Autoschau_2025_DSC_9234.jpg/1280px-Ford_Mustang_VII_GT_Rutesheimer_Autoschau_2025_DSC_9234.jpg",
  "MINI|Cooper Convertible": WIKI + "c/c4/Mini_Hatch_%28J01%29_Ditzingen_Mobil_IMG_9772_%28cropped%29.jpg/1280px-Mini_Hatch_%28J01%29_Ditzingen_Mobil_IMG_9772_%28cropped%29.jpg",
  "Honda|CBR500R": WIKI + "7/77/2023_Honda_CB500_Hornet.jpg/1280px-2023_Honda_CB500_Hornet.jpg",
};

const FIRST = ["Ahmed", "Mohamed", "Mona", "Sara", "Karim", "Nour", "Hana", "Tarek", "Laila", "Mostafa", "Yasmin", "Ali"];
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
  const [admin, moderator, demoUser, demoSeller] = users;
  const otherDemo = (ownerId) => (demoUser._id.equals(ownerId) ? demoSeller : demoUser);
  const sellers = users.filter((u) => u.role === "user");
  console.log(`Created ${users.length} users`);

  // ---- cars spread over the last 6 months ----
  const carDocs = [];
  for (let i = 0; i < CAR_COUNT; i++) {
    const [brand, model, category, base] = pick(CATALOG);
    const year = between(2012, new Date().getFullYear());
    const age = new Date().getFullYear() - year;
    const condition = age === 0 ? "new" : age < 3 && rand() > 0.5 ? "certified-pre-owned" : "used";
    const roll = rand();
    const status = roll < 0.55 ? "active" : roll < 0.75 ? "sold" : roll < 0.9 ? "pending" : "rejected";
    carDocs.push({
      title: `${brand} ${model} ${year} - ${condition === "new" ? "Zero km" : "Well maintained"}`,
      owner: (i % 2 === 0 ? demoUser : demoSeller)._id,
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
      images: [CAR_IMAGES[`${brand}|${model}`]].filter(Boolean),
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
  for (const car of published.slice(0, 6)) {
    const buyer = otherDemo(car.owner);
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
    const car = published[(i + 6) % published.length];
    const reporter = otherDemo(car.owner);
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
