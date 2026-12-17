// Seeds a dashboard admin, or resets the password of an existing one. This is how the first admin
// is created; everyone else is invited from the Team page in the dashboard.
//
//   npm run seed -- --email you@example.com --name "Your Name" [--username yourname]
//   (npm run create-admin is the same command)
//
// A strong random password is generated and printed once. Only its scrypt hash is stored
// (same format as src/server/auth/password.ts). Reads MONGODB_URI from .env.
import { randomBytes, scrypt } from "node:crypto";
import { parseArgs } from "node:util";
import mongoose from "mongoose";

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" }, username: { type: "string" } } });
const email = values.email?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: npm run seed -- --email you@example.com --name "Your Name" [--username yourname]');
  process.exit(1);
}
const name = values.name?.trim() || email.split("@")[0];
// Same rule as src/lib/username.ts
const username = values.username?.trim().toLowerCase();
if (username !== undefined && !/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username)) {
  console.error("Username: 3–30 characters: letters, numbers, dots, dashes or underscores. No @.");
  process.exit(1);
}

const N = 2 ** 15, R = 8, P = 1;
const password = randomBytes(15).toString("base64url"); // 20 characters
const salt = randomBytes(16);
const hash = await new Promise((resolve, reject) =>
  scrypt(password.normalize("NFKC"), salt, 64, { N, r: R, p: P, maxmem: 128 * N * R * 2 }, (e, k) => (e ? reject(e) : resolve(k))),
);
const passwordHash = ["scrypt", N, R, P, salt.toString("base64url"), hash.toString("base64url")].join("$");

await mongoose.connect(process.env.MONGODB_URI);
const users = mongoose.connection.db.collection("users");
await users.createIndex({ email: 1 }, { unique: true });
await users.createIndex({ username: 1 }, { unique: true, sparse: true });
if (username && (await users.findOne({ username, email: { $ne: email } }))) {
  console.error(`The username "${username}" is already taken.`);
  await mongoose.disconnect();
  process.exit(1);
}
const now = new Date();
const result = await users.updateOne(
  { email },
  {
    $set: { name, passwordHash, role: "admin", status: "active", failedLogins: 0, updatedAt: now, ...(username ? { username } : {}) },
    $unset: { lockedUntil: 1 },
    $setOnInsert: { email, createdAt: now },
  },
  { upsert: true },
);
// A password reset also signs the account out everywhere.
const user = await users.findOne({ email }, { projection: { _id: 1 } });
await mongoose.connection.db.collection("sessions").deleteMany({ userId: user._id });
await mongoose.disconnect();

console.log(`\n${result.upsertedCount ? "Created admin" : "Reset password for"} ${email}${username ? ` (username: ${username})` : ""}`);
console.log(`Password: ${password}`);
console.log("\nSave it in your password manager now. It is not stored anywhere and will not be shown again.\n");
