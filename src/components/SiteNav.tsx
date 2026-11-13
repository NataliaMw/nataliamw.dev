import Link from "next/link";

export function SiteNav() {
  return (
    <nav className="topnav" aria-label="Site">
      <a href="/">Natalia Mawyin</a>
      <span className="topnav-links">
        <Link href="/work/">Case studies</Link>
        <Link href="/cv/">CV</Link>
      </span>
    </nav>
  );
}
