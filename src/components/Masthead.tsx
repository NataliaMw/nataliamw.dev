import Link from "next/link";

export function Masthead() {
  return (
    <header className="masthead">
      <Link href="/" className="masthead-title">Chart No. 1 <i>Estero Salado</i></Link>
      <nav aria-label="Sheet">
        <Link href="/#index">Index to Soundings</Link>
        <Link href="/#directions">Sailing Directions</Link>
        <Link href="/#notes">Notes and Cautions</Link>
        <Link href="/cv/">Table of Corrections</Link>
        <Link href="/resume/">Plain resume</Link>
      </nav>
    </header>
  );
}
