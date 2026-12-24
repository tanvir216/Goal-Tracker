import "./globals.css";
import Providers from "@/components/Providers";

export const metadata = {
  title: "Goal Tracker — প্রতিদিনের লক্ষ্য",
  description: "Track any fixed goal day by day: IELTS, university exam, skill, fitness and more. Weekly hours report, streaks and milestones.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
