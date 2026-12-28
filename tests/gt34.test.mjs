import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read=(p)=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("login, OTP and Google land on homepage",()=>{
  for(const f of ["components/AuthForm.js","components/GoogleButton.js"]){
    const s=read(f); assert.ok(s.includes('router.push("/")'),f);
    assert.ok(!s.includes('router.push("/dashboard")'),f);
  }
});
test("phone bottom bar shows Admin for admins",()=>{
  const s=read("components/TopBar.js");
  assert.ok(s.includes('grid-cols-6'));
  assert.ok(s.includes('label: "Admin"'));
  assert.ok(s.includes('href: "/admin"'));
});
test("Account profile has Admin Panel button for admins",()=>{
  const s=read("app/settings/page.js");
  assert.ok(s.includes('user.role === "admin"'));
  assert.ok(s.includes('href="/admin"'));
});
test("service worker cache bumped",()=>{
  assert.ok(read("public/sw.js").includes("goal-tracker-v16"));
});
test("medium sizing: root font and calendar capped",()=>{
  assert.ok(read("app/globals.css").includes("font-size: 14.5px"));
  const d=read("app/dashboard/page.js");
  assert.ok(d.includes("max-w-sm grid-cols-7"));
  assert.ok(!d.includes("text-5xl") && !d.includes("text-6xl"));
});
