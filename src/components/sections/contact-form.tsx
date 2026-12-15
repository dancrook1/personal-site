"use client";

import { ArrowUpRight } from "lucide-react";
import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";

import {
  HONEYPOT_FIELD,
  MESSAGE_MAX,
  NAME_MAX,
  parseContact,
  topics,
  type ContactErrors,
  type ContactField,
  type ContactResult,
} from "@/lib/contact";
import { sendContact } from "@/lib/send-contact";
import { cn } from "@/lib/utils";

type FormState =
  | { status: "editing"; errors: ContactErrors; failed: boolean }
  | { status: "sent"; email: string };

const editing: FormState = { status: "editing", errors: {}, failed: false };
/** Focus order for the first invalid field. */
const fieldOrder: readonly ContactField[] = ["name", "email", "message"];

function toFormState(result: ContactResult): FormState {
  switch (result.status) {
    case "sent":
      return result;
    case "invalid":
      return { status: "editing", errors: result.errors, failed: false };
    case "failed":
      return { status: "editing", errors: {}, failed: true };
  }
}

function focusField(form: HTMLFormElement, field: ContactField) {
  const control = form.elements.namedItem(field);
  if (control instanceof HTMLElement) control.focus();
}

export function ContactForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<FormState>(editing);
  const [messageLength, setMessageLength] = useState(0);
  const [pending, startTransition] = useTransition();

  if (state.status === "sent") {
    return (
      <SentConfirmation
        email={state.email}
        onSendAnother={() => {
          flushSync(() => {
            setState(editing);
            setMessageLength(0);
          });
          if (formRef.current) focusField(formRef.current, "name");
        }}
      />
    );
  }

  const { errors } = state;

  function showErrors(form: HTMLFormElement, next: ContactErrors) {
    setState({ status: "editing", errors: next, failed: false });
    const first = fieldOrder.find((field) => next[field]);
    if (first) focusField(form, first);
  }

  function clearError(field: ContactField) {
    setState((prev) =>
      prev.status === "editing" && prev.errors[field]
        ? { ...prev, errors: { ...prev.errors, [field]: undefined } }
        : prev,
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const parsed = parseContact(data);
    if (!parsed.ok) return showErrors(form, parsed.errors);

    startTransition(async () => {
      const result = await sendContact(data);
      startTransition(() => {
        if (result.status === "invalid") showErrors(form, result.errors);
        else setState(toFormState(result));
      });
    });
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      aria-label="Contact"
      className="relative flex flex-col bg-well ring-1 ring-border ring-inset"
    >
      <div className="grid sm:grid-cols-2">
        <Field id="contact-name" label="Name" error={errors.name}>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            maxLength={NAME_MAX}
            placeholder="Your name"
            onChange={() => clearError("name")}
            {...describedBy("contact-name", errors.name)}
            className={controlClass}
          />
        </Field>
        <Field id="contact-email" label="Email" error={errors.email} className="border-t sm:border-t-0 sm:border-l">
          <input
            id="contact-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@company.co.uk"
            onChange={() => clearError("email")}
            {...describedBy("contact-email", errors.email)}
            className={controlClass}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-1.5 border-t px-3.5 pt-3 pb-3.25">
        <span id="contact-topic" className="font-mono text-caption text-faint">
          Topic
        </span>
        <div role="radiogroup" aria-labelledby="contact-topic" className="flex flex-wrap gap-2 pt-1 pb-0.5">
          {topics.map((topic) => (
            <label
              key={topic}
              className="group/option flex cursor-pointer items-center gap-2 border bg-background px-2.75 py-1.5 text-label text-muted-foreground transition-colors duration-150 ease-out-quint select-none hover:text-foreground has-checked:border-tint has-checked:bg-tint/10 has-checked:text-foreground has-focus-visible:outline has-focus-visible:outline-offset-2 has-focus-visible:outline-tint"
            >
              <input type="radio" name="topic" value={topic} className="sr-only" />
              <span aria-hidden className="hidden size-1.75 bg-tint group-has-checked/option:block" />
              {topic}
            </label>
          ))}
        </div>
      </div>

      <Field id="contact-message" label="Message" error={errors.message} className="border-t">
        <textarea
          id="contact-message"
          name="message"
          maxLength={MESSAGE_MAX}
          placeholder="Your message"
          onChange={(event) => {
            setMessageLength(event.currentTarget.value.length);
            clearError("message");
          }}
          {...describedBy("contact-message", errors.message)}
          className={cn(controlClass, "h-36 resize-none")}
        />
        <p className="text-right font-mono text-caption text-faint tabular-nums">
          {messageLength} / {MESSAGE_MAX}
        </p>
      </Field>

      {/* Hidden from people. Bots that fill every field land here and get dropped by the server. */}
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Company
          <input name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex items-center justify-end gap-4 border-t px-3.5 py-3">
        {state.failed && (
          <p role="alert" className="mr-auto text-label text-destructive">
            That didn&apos;t send. Give it another go in a minute.
          </p>
        )}
        <SendButton pending={pending} />
      </div>
    </form>
  );
}

const controlClass =
  "w-full bg-transparent text-body text-foreground caret-tint outline-none placeholder:text-placeholder";

function describedBy(id: string, error: string | undefined) {
  return error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};
}

/** A labelled cell of the form grid. Focus outlines it in the tint, an error outlines it in red. */
function Field({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  error: string | undefined;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "group/field flex flex-col gap-1.5 px-3.5 pt-3 pb-3.25 -outline-offset-1 transition-colors duration-150 ease-out-quint",
        error ? "outline outline-destructive" : "focus-within:bg-tint/5 focus-within:outline focus-within:outline-tint",
        className,
      )}
    >
      <label
        htmlFor={id}
        className={cn(
          "font-mono text-caption transition-colors duration-150 ease-out-quint",
          error ? "text-destructive" : "text-faint group-focus-within/field:text-tint",
        )}
      >
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-label text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** The ruler underline button from the design. The ruler turns tint on hover and marches while sending. */
function SendButton({ pending }: { pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="group/send flex h-10 cursor-pointer flex-col justify-center gap-1.75 outline-none disabled:cursor-wait"
    >
      <span className="flex items-center gap-1.5 text-sm leading-[1.2] font-medium text-foreground">
        Send message
        <ArrowUpRight
          aria-hidden
          className={cn(
            "size-3.5 transition duration-200 ease-out-quint group-hover/send:text-tint group-focus-visible/send:text-tint motion-safe:group-hover/send:translate-x-0.5 motion-safe:group-hover/send:-translate-y-0.5",
            pending ? "text-tint" : "text-muted-foreground",
          )}
        />
      </span>
      <span
        aria-hidden
        className={cn(
          "ruler group-hover/send:text-tint group-focus-visible/send:text-tint",
          pending ? "text-tint motion-safe:animate-ruler-march" : "text-white/40",
        )}
      />
    </button>
  );
}

function SentConfirmation({ email, onSendAnother }: { email: string; onSendAnother: () => void }) {
  return (
    <div role="status" className="flex flex-col gap-3.5 bg-well px-6 pt-6 pb-6.5 ring-1 ring-border ring-inset">
      <div className="flex items-center gap-3">
        <span aria-hidden className="size-2.25 bg-tint" />
        <h3 tabIndex={-1} ref={(el) => el?.focus()} className="text-title font-medium outline-none">
          Message sent
        </h3>
      </div>
      <p className="text-body text-muted-foreground">I&apos;ll reply to {email}.</p>
      <button
        type="button"
        onClick={onSendAnother}
        className="link-underline cursor-pointer self-start font-mono text-label leading-relaxed"
      >
        Send another message ↗
      </button>
    </div>
  );
}
