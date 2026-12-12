"use client";

import { useActionState, type ReactNode } from "react";
import { Check, Loader2, Plus } from "lucide-react";
import { createSection, updateSection } from "@/lib/actions/catalogue-admin";
import type { AdminResult } from "@/lib/actions/admin";

/* Forms for Admin -> Sections. The list itself is server-rendered; these are
   the parts that need to show "Saved" or an error without a page reload. */

type Section = {
  id: string;
  slug: string;
  title: string;
  menuLabel: string | null;
  subtitle: string | null;
  description: string | null;
  showInMenu: boolean;
};

export function NewSectionForm() {
  const [state, action, pending] = useActionState<AdminResult, FormData>(createSection, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Section name" name="title" placeholder="e.g. Handbags" required />
      <Field label="Short name for the menu (optional)" name="menuLabel" placeholder="e.g. Bags" />
      <Field label="Tagline (optional)" name="subtitle" placeholder="A line shown under the name" className="sm:col-span-2" />
      <Area label="Description (optional)" name="description" placeholder="Shown at the top of the section page, and to Google." />
      <MenuToggle defaultChecked />
      <Footer state={state} pending={pending}>
        <Plus size={16} aria-hidden="true" />
        Add section
      </Footer>
    </form>
  );
}

export function EditSectionForm({ section }: { section: Section }) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(updateSection, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={section.id} />
      <Field label="Section name" name="title" defaultValue={section.title} required />
      <Field label="Short name for the menu" name="menuLabel" defaultValue={section.menuLabel ?? ""} placeholder={section.title} />
      <Field label="Tagline" name="subtitle" defaultValue={section.subtitle ?? ""} />
      <Field
        label="Web address"
        name="slug"
        defaultValue={section.slug}
        prefix="/collections/"
        hint="Changing it keeps old links working."
      />
      <Area label="Description" name="description" defaultValue={section.description ?? ""} />
      <MenuToggle defaultChecked={section.showInMenu} />
      <Footer state={state} pending={pending}>Save changes</Footer>
    </form>
  );
}

/** A small form that asks "are you sure?" before it submits. */
export function ConfirmForm({
  action,
  message,
  children,
  className,
}: {
  action: (formData: FormData) => void | Promise<void>;
  message: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </form>
  );
}

/* ---------------------------------------------------------------- parts */

function Field({
  label, name, defaultValue, placeholder, required, prefix, hint, className,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  prefix?: string;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={"flex flex-col gap-1.5 " + (className ?? "")}>
      <span className="text-xs font-medium text-ink-muted">{label}</span>
      <span className="flex h-11 items-center rounded-lg border border-border-control bg-surface focus-within:border-ink">
        {prefix ? <span className="pl-3 text-sm text-ink-muted">{prefix}</span> : null}
        <input
          name={name}
          defaultValue={defaultValue}
          placeholder={placeholder}
          required={required}
          className="h-full w-full min-w-0 rounded-lg bg-transparent px-3 text-base text-ink outline-none"
        />
      </span>
      {hint ? <span className="text-xs text-ink-muted">{hint}</span> : null}
    </label>
  );
}

function Area({ label, name, defaultValue, placeholder }: { label: string; name: string; defaultValue?: string; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1.5 sm:col-span-2">
      <span className="text-xs font-medium text-ink-muted">{label}</span>
      <textarea
        name={name}
        rows={3}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="rounded-lg border border-border-control bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-ink"
      />
    </label>
  );
}

function MenuToggle({ defaultChecked }: { defaultChecked: boolean }) {
  return (
    <label className="flex items-center gap-3 sm:col-span-2">
      <input type="checkbox" name="showInMenu" defaultChecked={defaultChecked} className="size-5 accent-[var(--color-surface-brand)]" />
      <span className="text-sm text-ink">Show in the shop menu</span>
    </label>
  );
}

function Footer({ state, pending, children }: { state: AdminResult; pending: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-surface-brand px-5 text-sm font-medium text-ink-on-brand hover:bg-surface-brand-hover disabled:opacity-50"
      >
        {pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : children}
      </button>
      <p role="status" aria-live="polite" className="text-sm">
        {state?.ok ? (
          <span className="flex items-center gap-2 text-ink-wellness">
            <Check size={15} aria-hidden="true" />
            {state.message}
          </span>
        ) : state && !state.ok ? (
          <span className="text-danger">{state.error}</span>
        ) : null}
      </p>
    </div>
  );
}
