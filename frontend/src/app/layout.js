
import "./globals.css";

export const metadata = {
  title: "MediChannel",
  description: "Hospital channelling and appointment system",
  icons: {
    icon: "/Images/logo.png",
    shortcut: "/Images/logo.png",
    apple: "/Images/logo.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
