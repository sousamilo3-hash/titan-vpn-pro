
import "./globals.css";

export const metadata = {
  title: "TITAN VPN PRO",
  description: "Painel profissional de gerenciamento SSH",
  applicationName: "TITAN VPN PRO",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#090e1c",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
