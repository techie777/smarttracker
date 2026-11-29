import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SessionProviderWrapper } from "@/components/providers/session-provider";
import { SafeThemeProvider } from "@/components/providers/safe-theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SmartTracker - Fleet ERP",
  description: "Next-generation ERP system for fleet logistics and financial tracking",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased overflow-x-hidden`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var s = localStorage.getItem('smarttracker_font_scale');
                if (s) {
                  var scale = parseInt(s, 10);
                  if (scale >= 80 && scale <= 140) {
                    var px = Math.round(16 * (scale / 100) * 10) / 10;
                    document.documentElement.style.setProperty('--app-font-size', px + 'px');
                  }
                } else {
                  document.documentElement.style.setProperty('--app-font-size', '16.5px');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body 
        className="min-h-full flex flex-col bg-background text-on-surface transition-colors duration-300 overflow-x-hidden"
        suppressHydrationWarning
      >
        <SafeThemeProvider 
          attribute="class" 
          defaultTheme="dark" 
          enableSystem={false} 
          disableTransitionOnChange
        >
          <SessionProviderWrapper>
            {children}
          </SessionProviderWrapper>
        </SafeThemeProvider>
      </body>
    </html>
  );
}
