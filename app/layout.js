import "./globals.css";
import Providers from "@/components/Providers";
import PwaInstall from "@/components/PwaInstall";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Goal Tracker — প্রতিদিনের লক্ষ্য",
  description: "Track any fixed goal day by day: IELTS, university exam, skill, fitness and more. Weekly hours report, streaks and milestones.",
  manifest: "/manifest.webmanifest",
  applicationName: "Goal Tracker",
  appleWebApp: {
    capable: true,
    title: "Goal Tracker",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport = {
  themeColor: "#07130d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="bn">
      <body>
        <Providers>
          {children}
          <Footer />
          <PwaInstall />
        </Providers>
      </body>
    </html>
  );
}
