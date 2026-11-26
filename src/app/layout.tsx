import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "PayoNeer · Engineering, together", template: "%s | PayoNeer" },
  description: "Find the right faculty guidance, plan your consultations, and move your engineering ideas forward.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
