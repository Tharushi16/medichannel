
import "./globals.css";
import { CurrentUserProvider } from "../components/auth/CurrentUserProvider";

export const metadata = {
  title: "MediChannel | Hospital Management System",
  description:
    "MediChannel - Hospital channelling and appointment management system.",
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
        <CurrentUserProvider>
          {children}
        </CurrentUserProvider>
      </body>
    </html>
  );
}
