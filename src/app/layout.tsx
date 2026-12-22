import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LiveLesson – Live classes for JAMB, WAEC, NECO and GCE",
  description:
    "Live classes for JAMB, WAEC, NECO and GCE. Learn live with a teacher, see your timetable in one place, and keep the notes from every class. Join from your phone.",
};

export const viewport: Viewport = {
  themeColor: "#0F6B4A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen">
        {/* First thing a keyboard user reaches: jumps past the header and menus. */}
        <a
          href="#main"
          className="sr-only rounded-xl bg-white px-4 py-3 font-semibold text-ink shadow-lg focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
