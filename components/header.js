import Link from "next/link";

import { signOutAction } from "@/app/actions/auth.js";

const navigationLinks = [
  { href: "/dashboard", label: "Dashboard", page: "dashboard" },
  { href: "/my-page", label: "My Page", page: "my-page" },
  {
    href: "/notice-board",
    label: "Notice Board",
    page: "notice-board",
  },
];

export default function Header({ currentPage, userName }) {
  return (
    <header>
      <nav aria-label="Primary navigation">
        <strong>Roommate</strong>

        {navigationLinks.map((link) => (
          <Link
            aria-current={currentPage === link.page ? "page" : undefined}
            href={link.href}
            key={link.href}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <p>Signed in as {userName}</p>

      <form action={signOutAction}>
        <button type="submit">Log out</button>
      </form>
    </header>
  );
}
