# Goal Tracker — সম্পূর্ণ Setup Guide (বাংলা)

এই Website-এ আসল **Email/Password Login + Google Sign-In + User/Admin Role** আছে, আগের PixelMart/TurfBook-এর মতোই। নিচের ধাপগুলো একবার করলেই চলবে।

> ⚠️ **সবচেয়ে জরুরি কথা:** MongoDB-এর Password, JWT Secret, Google Client Secret বা নিজের Account-এর Password কখনো Chat-এ পাঠাবেন না, কারো সঙ্গে Share করবেন না। এগুলো শুধু আপনার `.env.local` ফাইল আর Vercel-এর Environment Variables-এ বসবে।

---

## ধাপ ১: Project খুলুন (Windows PowerShell)

Zip টা Download করে Extract করুন, তারপর PowerShell-এ Project ফোল্ডারে যান। আপনার PowerShell 5.1-এ `&&` চলে না, তাই `;` ব্যবহার করুন। `npm` কাজ না করলে `npm.cmd` লিখুন।

```powershell
cd "C:\path\to\goal-tracker"
npm.cmd install
```

## ধাপ ২: MongoDB Atlas (Database)

1. https://www.mongodb.com/atlas — Login করে একটা **Free (M0) Cluster** বানান (আগের Project-এর Cluster-ও ব্যবহার করা যাবে, শুধু Database-এর নাম আলাদা রাখুন)।
2. **Database Access** → Add New Database User → Username ও Password দিন (Password টা নিজের কাছে রাখুন)।
3. **Network Access** → Add IP Address → **Allow Access from Anywhere (0.0.0.0/0)** — Vercel থেকে ঢুকতে এটা লাগবে।
4. **Database → Connect → Drivers** → Connection String টা Copy করুন। দেখতে এমন হবে:
   `mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/goal-tracker?retryWrites=true&w=majority`
   এখানে `USERNAME`/`PASSWORD`-এর জায়গায় আপনার আসল Username/Password বসবে, আর `goal-tracker` হলো Database-এর নাম।

## ধাপ ৩: .env.local ফাইল বানান

Project ফোল্ডারে `.env.example` ফাইলটা Copy করে নাম দিন `.env.local`, তারপর ভেতরে আপনার মান বসান:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

```env
MONGODB_URI=mongodb+srv://আপনার-username:আপনার-password@cluster0.xxxxx.mongodb.net/goal-tracker?retryWrites=true&w=majority
JWT_SECRET=এখানে-অন্তত-৩২-অক্ষরের-একটা-লম্বা-random-লেখা-দিন
GOOGLE_CLIENT_ID=
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ADMIN_EMAILS=আপনার-email@gmail.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- **JWT_SECRET** বানাতে PowerShell-এ এই Command চালালে একটা Random লেখা পাবেন, সেটা Copy করে বসান:
  ```powershell
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- **ADMIN_EMAILS**-এ আপনার নিজের Email দিন। এই Email দিয়ে Sign Up/Login করলেই আপনি **Admin** হয়ে যাবেন। একাধিক Admin চাইলে Comma দিয়ে আলাদা করুন।

## ধাপ ৪: Local-এ চালিয়ে দেখুন

```powershell
npm.cmd run dev
```

Browser-এ খুলুন: http://localhost:3000
প্রথমে **Sign Up** করুন আপনার ADMIN_EMAILS-এর Email দিয়ে → আপনি Admin। তারপর IELTS Template দিয়ে প্রথম Goal বানিয়ে আজকের কাজে টিক দিয়ে দেখুন।

## ধাপ ৫: Google Sign-In চালু করুন

1. https://console.cloud.google.com — একটা Project বেছে নিন বা নতুন বানান।
2. **APIs & Services → OAuth consent screen** → External → App-এর নাম "Goal Tracker" ও আপনার Email দিয়ে Save করুন। তারপর **Publish App / In production** করুন, না হলে শুধু Test User-রাই Google Login করতে পারবে।
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID** → Application type: **Web application**।
4. **Authorized JavaScript origins**-এ যোগ করুন:
   - `http://localhost:3000`
   - আপনার Vercel Domain, যেমন `https://goal-tracker-xxxx.vercel.app` (Deploy-এর পর আসল Domain টা যোগ করবেন)
5. **Authorized redirect URIs খালি রাখুন** — এই Website Google Identity Services ব্যবহার করে, Redirect লাগে না।
6. Create করার পর **Client ID** টা Copy করে `.env.local`-এর দুই জায়গাতেই বসান:
   ```env
   GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxxx.apps.googleusercontent.com
   ```
7. Server Restart করুন (`Ctrl + C`, তারপর আবার `npm.cmd run dev`)। এখন Login Page-এ আসল Google Button আসবে।

## ধাপ ৬: Vercel-এ Deploy করুন

1. Project টা GitHub-এ Push করুন (`.env.local` Push হবে না, `.gitignore`-এ বাদ দেওয়া আছে — তবু Push-এর আগে দেখে নিন)।
2. https://vercel.com → **Add New → Project** → আপনার Repo Import করুন। Framework নিজে থেকেই Next.js ধরা পড়বে, Build Command বদলানোর দরকার নেই।
3. **Environment Variables**-এ `.env.local`-এর সবগুলো একে একে বসান:
   `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, আর `NEXT_PUBLIC_APP_URL`-এ আপনার Vercel Domain।
4. **Deploy** চাপুন। Deploy শেষে Domain টা Google Console-এর Authorized JavaScript origins-এ যোগ করতে ভুলবেন না (ধাপ ৫.৪), না হলে Live Site-এ Google Login কাজ করবে না।

## Admin হবেন কীভাবে?

- সবচেয়ে সহজ: `ADMIN_EMAILS`-এ আপনার Email রেখে সেই Email দিয়ে Sign Up/Login করুন — সঙ্গে সঙ্গে Admin।
- Admin হলে উপরে **Admin Panel** বোতাম আসবে। সেখানে সব User-এর তালিকা, মোট User/Admin/Goal সংখ্যা দেখা যাবে, আর যেকোনো User-কে Admin বা Admin-কে User করা যাবে।
- সাধারণ User Admin Panel-এ ঢুকতে পারবে না (Server থেকে 403 আসবে)।

## Demo Account (ঐচ্ছিক)

নিজে পরীক্ষা করতে চাইলে `.env.local`-এ এগুলো বসিয়ে Seed চালান। Password না দিলে Seed কিছুই বানাবে না।

```env
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=আপনার-বেছে-নেওয়া-password
SEED_USER_EMAIL=user@example.com
SEED_USER_PASSWORD=আপনার-বেছে-নেওয়া-password
```

```powershell
npm.cmd run seed
```

## Data কোথায় Save থাকে?

- মূল Data থাকে **MongoDB**-তে, প্রতিটা User-এর আলাদা। Refresh বা Browser বন্ধ করলেও মুছবে না।
- এর পাশাপাশি **Browser-এও (localStorage) Copy Save** থাকে, Note লিখতে লিখতে Refresh হলেও Draft ফিরে আসে, আর বাংলা/English পছন্দটাও Browser-এ Save থাকে।
- Dashboard-এর Report অংশ থেকে **Backup JSON Download** করা যায়, অন্য Browser/Phone-এ **Restore** করলে পুরোনো Data না মুছে Merge হয়।

## Test Checklist (নিজে যাচাই করুন)

- [ ] Email দিয়ে Sign Up → Dashboard খুলল
- [ ] Logout করে আবার Login হলো, ভুল Password দিলে Error দেখাল
- [ ] Google Button দিয়ে Login হলো (Client ID বসানোর পর)
- [ ] ADMIN_EMAILS-এর Email-এ Admin Panel দেখা গেল, অন্য Account-এ দেখা গেল না
- [ ] IELTS Goal বানিয়ে আজকের Block-এ টিক দিলে মিনিট ও Report বদলাল
- [ ] Page Refresh করলেও Data রইল
- [ ] বাংলা/English বদলানো গেল, Refresh-এর পরও পছন্দ রইল
- [ ] Backup Download করে Restore করা গেল
- [ ] Mobile-এ খুললে কোনো লেখা বাইরে বেরিয়ে যাচ্ছে না

## সমস্যা হলে

- **"MONGODB_URI is not set"** → `.env.local` ফাইলটা Project-এর মূল ফোল্ডারে আছে কিনা আর নাম ঠিক আছে কিনা দেখুন, তারপর Server Restart করুন।
- **MongoDB Connect হচ্ছে না** → Atlas-এ Network Access-এ 0.0.0.0/0 দেওয়া আছে কিনা, Username/Password ঠিক আছে কিনা দেখুন। Password-এ `@` বা `#`-এর মতো চিহ্ন থাকলে সেটা বদলে সহজ Password দিন।
- **Google Button আসছে না** → `NEXT_PUBLIC_GOOGLE_CLIENT_ID` বসানো ও Server Restart হয়েছে কিনা দেখুন।
- **Google Login-এ origin error** → যে Domain থেকে খুলছেন, সেটা Google Console-এর Authorized JavaScript origins-এ হুবহু আছে কিনা দেখুন (`http://localhost:3000`-এ শেষে `/` দেবেন না)।
- **`npm` কাজ করছে না** → `npm.cmd` লিখুন, অথবা PowerShell-এ একবার `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` চালান।
