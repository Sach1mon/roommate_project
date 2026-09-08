import "simpledotcss/simple.css";

export const metadata = {
  title: "Roommate",
  description: "Share a home and stay on the same page.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
