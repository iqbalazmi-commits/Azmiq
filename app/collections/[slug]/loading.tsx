/* Shown the moment a section is opened, while its page arrives: the heading
   and a grid of product cards in outline, so the tap feels instant. */

export default function CollectionLoading() {
  return (
    <div aria-busy="true" aria-label="Loading products" className="container-page pb-28 pt-6 md:pt-12">
      <div className="h-4 w-32 rounded bg-surface-sunken" />
      <div className="mt-6 h-14 w-64 rounded bg-surface-sunken motion-safe:animate-pulse md:mt-10" />
      <div className="mt-4 h-4 w-full max-w-xl rounded bg-surface-sunken" />
      <div className="mt-16 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:ml-[17rem]">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <div className="media-portrait rounded-lg bg-surface-sunken motion-safe:animate-pulse" />
            <div className="mt-4 h-4 w-4/5 rounded bg-surface-sunken" />
            <div className="mt-2 h-4 w-1/3 rounded bg-surface-sunken" />
          </div>
        ))}
      </div>
    </div>
  );
}
