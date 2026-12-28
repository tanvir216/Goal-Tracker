import "./globals.css";
import { Plus_Jakarta_Sans, Hind_Siliguri } from "next/font/google";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-jakarta", display: "swap" });
const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-hind", display: "swap" });
import Providers from "@/components/Providers";
import PwaInstall from "@/components/PwaInstall";
import Footer from "@/components/Footer";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://goal-tracker-liart.vercel.app";
const title = "Goal Tracker — প্রতিদিনের লক্ষ্য";
const description = "Track any fixed goal day by day: IELTS, university exam, skill, fitness and more. Weekly hours report, streaks and milestones.";

export const metadata = {
  metadataBase: new URL(appUrl),
  title,
  description,
  manifest: "/manifest.webmanifest",
  applicationName: "Goal Tracker",
  appleWebApp: { capable: true, title: "Goal Tracker", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: "Goal Tracker",
    title,
    description,
    url: "/",
    locale: "bn_BD",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Goal Tracker — প্রতিদিনের লক্ষ্য" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
};

export const viewport = { themeColor: "#E85D04", width: "device-width", initialScale: 1 };

const themeScript = `(function(){try{var t=localStorage.getItem("goal-tracker-theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;document.documentElement.classList.toggle("dark",t==="dark");document.documentElement.style.colorScheme=t;}var l=localStorage.getItem("goal-tracker-lang");if(l==="bn"||l==="en")document.documentElement.lang=l;}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <body className={`${jakarta.variable} ${hind.variable} font-sans antialiased`}>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Providers>
          {children}
          <Footer />
          <PwaInstall />
        </Providers>
      </body>
    </html>
  );
}
