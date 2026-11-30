import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-center px-6 py-24 md:px-12 xl:px-20">
      <p className="kicker">404</p>
      <h1 className="mt-5 font-display text-6xl font-medium">This page could not be found.</h1>
      <Link href="/" className="mt-10 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-gold hover:text-ivory">
        Return home
      </Link>
    </section>
  );
}
