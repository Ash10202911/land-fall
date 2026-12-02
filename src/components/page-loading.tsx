/**
 * Shown the moment someone taps a menu item, while the next page loads, so a tap always answers at once.
 * Shapes only (no text), in the layout of a typical page: a heading, then cards.
 */
export function PageLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl animate-pulse space-y-4 motion-reduce:animate-none" role="status" aria-label="Loading">
      <div className="h-4 w-32 rounded-full bg-muted" />
      <div className="h-8 w-56 rounded-xl bg-muted" />
      <div className="h-4 w-full max-w-md rounded-full bg-muted" />
      <div className="grid gap-4 pt-2 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-48 rounded-2xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
