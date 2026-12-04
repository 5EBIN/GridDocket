import Link from "next/link";
import "./globals.css";

export const metadata = { title: "GridKYC" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app">
          <nav>
            <div className="logo">Grid<span>KYC</span></div>
            <Link href="/">Documents</Link>
          </nav>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
