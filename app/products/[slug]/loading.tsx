/* Shown the moment a product link is tapped, while the page arrives, so the
   tap feels instant. Shaped like the real page (photo left, details right)
   so nothing jumps when it swaps in. */

export default function ProductLoading() {
  return (
    <div aria-busy="true" aria-label="Loading product" className="container-page pb-24 pt-6 md:pt-10">
      <div className="h-4 w-40 rounded bg-surface-sunken" />
      <div className="mt-6 grid grid-cols-1 gap-10 md:mt-8 md:gap-12 lg:grid-cols-2 lg:gap-20">
        <div className="media-portrait rounded-lg bg-surface-sunken motion-safe:animate-pulse" />
        <div className="flex flex-col gap-4 pt-2">
          <div className="h-3 w-32 rounded bg-surface-sunken" />
          <div className="h-10 w-4/5 rounded bg-surface-sunken motion-safe:animate-pulse" />
          <div className="h-10 w-3/5 rounded bg-surface-sunken motion-safe:animate-pulse" />
          <div className="mt-4 h-4 w-full rounded bg-surface-sunken" />
          <div className="h-4 w-5/6 rounded bg-surface-sunken" />
          <div className="mt-4 h-8 w-24 rounded bg-surface-sunken" />
          <div className="mt-6 flex gap-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 w-16 rounded-md bg-surface-sunken" />
            ))}
          </div>
          <div className="mt-6 h-14 w-full rounded-md bg-surface-sunken motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
