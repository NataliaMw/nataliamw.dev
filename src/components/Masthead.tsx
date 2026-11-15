import Link from "next/link";

const SHEETS = [
  { href: "/#index", label: "Index to Soundings", short: "Index" },
  { href: "/#directions", label: "Sailing Directions", short: "Directions" },
  { href: "/#notes", label: "Notes and Cautions", short: "Notes" },
  { href: "/cv/", label: "Table of Corrections", short: "Corrections" },
  { href: "/resume/", label: "Plain resume", short: "Plain resume" },
];

export function Masthead() {
  return (
    <header className="masthead">
      <Link href="/" className="masthead-title">Chart No. 1 <i>Estero Salado</i></Link>
      <nav className="nav-wide" aria-label="Sheet">
        {SHEETS.map((s) => <Link key={s.href} href={s.href} prefetch={false}>{s.label}</Link>)}
      </nav>
      <details className="nav-menu">
        <summary>Sheets</summary>
        <nav aria-label="Sheet, menu">
          {SHEETS.map((s) => <Link key={s.href} href={s.href} prefetch={false}>{s.label}</Link>)}
        </nav>
      </details>
    </header>
  );
}
