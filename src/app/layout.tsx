import type { Metadata } from "next";
import Link from "next/link";
import { ChatProvider } from "@/components/chat/ChatProvider";
import { CartProvider } from "@/components/CartProvider";
import { CartLink } from "@/components/CartLink";
import "./globals.css";
export const metadata: Metadata = {
  title: "Aurelle - shop and assistant",
  description: "A demo shop with an AI shopping assistant",
  // The demo stays out of search results, but its links (author, source code) may be followed.
  robots: { index: false, follow: true },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <ChatProvider>
            <div className="demo-bar">
              Demo store with mock products and no checkout.
            </div>
            <header>
              <Link className="brand" href="/">
                Aurelle<span>Homeware collection</span>
              </Link>
              <nav aria-label="Main navigation">
                <Link href="/">Products</Link>
                <Link className="assistant-link" href="/chat">
                  <svg
                    aria-hidden="true"
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <path d="M12 3v3M4 11H2m20 0h-2" />
                    <rect x="4" y="6" width="16" height="14" rx="3" />
                    <circle cx="9" cy="12" r="1" />
                    <circle cx="15" cy="12" r="1" />
                    <path d="M9 16h6" />
                  </svg>
                  Shopping assistant
                </Link>
                <CartLink />
              </nav>
            </header>
            <main>{children}</main>
            <footer className="site-footer">
              <span>Demo store / Prices in EUR / No real orders</span>
              <span>
                Built by{" "}
                <a href="https://michalsalek.com/" rel="author">
                  Michał Sałek
                </a>
              </span>
              <a
                href="https://github.com/MichalSalek/ecommerce-agent-ai"
                target="_blank"
                rel="noopener noreferrer"
              >
                Source & architecture ↗
              </a>
            </footer>
          </ChatProvider>
        </CartProvider>
      </body>
    </html>
  );
}
