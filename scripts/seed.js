/* Optional demo seed. It only runs when passwords are set in .env.local:
   SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_EMAIL, SEED_USER_PASSWORD
   Run: npm run seed   (PowerShell: npm.cmd run seed) */
const fs = require("fs");
const path = require("path");
for (const file of [".env.local", ".env"]) {
  const p = path.join(process.cwd(), file);
  if (fs.existsSync(p)) {
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
    }
  }
}
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

async function main() {
  const { MONGODB_URI, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_USER_EMAIL, SEED_USER_PASSWORD } = process.env;
  if (!MONGODB_URI) { console.log("MONGODB_URI is not set. Fill .env.local first (see SETUP-BN.md)."); return; }
  if (!SEED_ADMIN_PASSWORD && !SEED_USER_PASSWORD) {
    console.log("No seed passwords set, so nothing was created.");
    console.log("Set SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD (and optionally SEED_USER_*) in .env.local, then run again.");
    return;
  }
  await mongoose.connect(MONGODB_URI);
  const User = mongoose.models.User || mongoose.model("User", new mongoose.Schema({
    name: String, email: { type: String, unique: true }, passwordHash: String, googleId: String,
    avatar: String, provider: String, role: String,
  }, { timestamps: true }));
  const make = async (email, password, name, role) => {
    if (!email || !password) return;
    await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      { name, email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 10), provider: "email", role },
      { upsert: true }
    );
    console.log(`Seeded ${role}: ${email}`);
  };
  await make(SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, "Demo Admin", "admin");
  await make(SEED_USER_EMAIL, SEED_USER_PASSWORD, "Demo User", "user");
  await mongoose.disconnect();
  console.log("Done. Log in with the emails/passwords you set in .env.local.");
}
main().catch((e) => { console.error(e.message); process.exit(1); });
