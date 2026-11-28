"use client";

import { useActionState } from "react";
import { Loader2, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { resendOrderEmails, sendAdminTestEmail, type AdminResult } from "@/lib/actions/admin";

function Status({ state }: { state: AdminResult }) {
  return (
    <p role="status" aria-live="polite" className="text-sm leading-relaxed">
      {state?.ok ? (
        <span className="text-ink-wellness">{state.message}</span>
      ) : state && !state.ok ? (
        <span className="text-danger">{state.error}</span>
      ) : null}
    </p>
  );
}

/** Payments page: send one test email to the order-alert address. */
export function TestEmailForm() {
  const [state, formAction, pending] = useActionState<AdminResult, FormData>(sendAdminTestEmail, null);
  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <div>
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Mail size={16} aria-hidden="true" />}
          {pending ? "Sending" : "Send test email"}
        </Button>
      </div>
      <Status state={state} />
    </form>
  );
}

/** Order page: send the receipt and the new-order alert again. */
export function ResendOrderEmailsForm({ orderId }: { orderId: string }) {
  const [state, formAction, pending] = useActionState<AdminResult, FormData>(resendOrderEmails, null);
  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
          {pending ? "Sending" : "Resend receipt and alert"}
        </Button>
      </div>
      <Status state={state} />
    </form>
  );
}
