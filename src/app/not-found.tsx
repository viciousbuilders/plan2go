import Link from "next/link";

/**
 * Any address the site has no page for, drawn as a missing trip is: the same
 * heading, the same sentence saying what happened and what to do, and the
 * same way on. Without it Next drew its own page, on pure white, or pure
 * black for a reader whose system is dark, neither of which this product
 * allows. A trip that is not there has its own page beside the trip's, which
 * says so in a trip's words.
 */
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-[520px] px-5 py-16">
      <h1 className="font-display text-title text-ink">No page at this address</h1>
      <p className="mt-3 text-body text-ink-muted">
        The address may have a character wrong, or the page may have moved. Check the link
        you were sent, or start planning a trip.
      </p>
      <p className="mt-6">
        <Link
          href="/"
          className="inline-flex rounded-pill bg-terracotta px-5 py-[10px] text-body font-semibold text-paper hover:bg-terracotta-600 active:bg-terracotta-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
        >
          Start planning
        </Link>
      </p>
    </main>
  );
}
