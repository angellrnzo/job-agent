import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "job_agent",
  description: "Motor de empleo para agente IA",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
