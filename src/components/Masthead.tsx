import Link from "next/link";

export function Masthead({ current }: { current?: "sheet" | "stations" | "index" }) {
  return (
    <header className="masthead furniture">
      <Link href="/" aria-current={current === "sheet" ? "page" : undefined}>
        Hoja Guayaquil
      </Link>
      <nav aria-label="Sheet">
        <Link href="/work/" aria-current={current === "stations" ? "page" : undefined}>
          Stations
        </Link>
        <Link href="/cv/" aria-current={current === "index" ? "page" : undefined}>
          Index (CV)
        </Link>
        <Link href="/?plain=1">Plain</Link>
      </nav>
    </header>
  );
}
