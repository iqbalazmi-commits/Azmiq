import { Loader2 } from "lucide-react";

/* Shown instantly while the (dynamic) basket page loads, so tapping
   "View basket" on a phone never looks like nothing happened. */
export default function CartLoading() {
  return (
    <div className="container-page py-12" role="status" aria-label="Loading your basket">
      <h1 className="font-serif text-4xl text-ink">Your basket</h1>
      <hr className="rule-accent mt-6" />
      <p className="mt-12 flex items-center gap-2 text-ink-muted">
        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
        Loading your basket…
      </p>
    </div>
  );
}
