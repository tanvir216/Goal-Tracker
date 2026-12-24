# Goal Tracker — প্রতিদিনের লক্ষ্য

A standalone, deployable goal tracker: fix any goal (IELTS Band 8.0, university academic exam, new skill, language, fitness, job preparation, custom) and track it day by day.

**Stack:** Next.js 15 (App Router, JavaScript) · HeroUI 2.8 + Tailwind CSS 3 · MongoDB (Mongoose) · JWT in httpOnly cookie · bcryptjs · Google Identity Services with server-side ID-token verification.

> HeroUI is pinned to 2.8.10 (with Tailwind 3) because HeroUI v3 changed its API and needs Tailwind 4; 2.8 installs and builds cleanly with Next 15.5 + React 19.1.

## Features
- Email/password sign up + login + logout, Google sign-in (when Client ID is set), protected dashboard, per-user data separation
- Roles: `user` / `admin`. Emails in `ADMIN_EMAILS` become admin automatically. Admin panel lists users, changes roles, shows stats. Admin APIs return 403 for normal users.
- Goal templates (IELTS with Grammar 35, Vocabulary 25, Listening 45, Reading 45, Writing 55, Speaking+Review 35 and target L8.5/R8.5/W7.0/S7.5; University Exam; New Skill; Language; Fitness; Job Preparation; Custom), start/end dates, daily blocks, milestones
- Day-by-day ticking with minutes and note, focus timer, streak, 12-week heatmap, progress %, days remaining, achievement badges
- Weekly report: this week vs last week hours, per-goal split, best day, copyable summary; daily and monthly totals
- IELTS module: baseline/mock/retest scores with graph and two weakest skills, 9 grammar topics, 6-topic vocabulary notebook with collocation + word form, error log, Dec 2026–Jun 2027 roadmap
- Browser persistence: localStorage mirror + note draft autosave, language choice saved, JSON backup export and merge-restore (never wipes existing data)
- English/Bangla toggle, TurfBook-style floodlit design (cream, ink-green, volt lime, ember orange), responsive

## Quick start
See **SETUP-BN.md** for full step-by-step Bengali instructions (Windows PowerShell, MongoDB Atlas, Google OAuth, Vercel).

```bash
npm install
cp .env.example .env.local   # fill in your own values
npm run dev                  # http://localhost:3000
```

Optional demo seed (only runs when `SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD` are set in `.env.local`):
```bash
npm run seed
```

Never commit `.env.local` and never share your MongoDB password, JWT secret, or account passwords with anyone.
