export default function manifest() {
  return {
    name: "Goal Tracker — প্রতিদিনের লক্ষ্য",
    short_name: "Goal Tracker",
    description: "Track any fixed goal day by day: IELTS, university exam, skill, fitness and more. Weekly hours report, streaks and milestones.",
    id: "/dashboard",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "bn",
    dir: "ltr",
    background_color: "#f6f3e7",
    theme_color: "#07130d",
    categories: ["productivity", "education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Dashboard", short_name: "Dashboard", description: "Open today's goals", url: "/dashboard", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Monthly report", short_name: "Report", description: "Open the monthly report", url: "/report", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] },
    ],
  };
}
