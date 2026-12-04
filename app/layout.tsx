import Shell from "@/components/Shell";
import "./globals.css";

export const metadata = { title: "GridKYC" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
