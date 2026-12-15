// Shared by the form, for instant errors, and the server action, which cannot trust the browser.

export const topics = ["A website", "Internal tool", "Automation", "Something else"] as const;
export type Topic = (typeof topics)[number];

export const NAME_MAX = 100;
export const MESSAGE_MAX = 1000;

export type ContactMessage = {
  name: string;
  email: string;
  topic: Topic | null;
  message: string;
};

export type ContactField = "name" | "email" | "message";
export type ContactErrors = Partial<Record<ContactField, string>>;

export type ParsedContact =
  | { ok: true; value: ContactMessage }
  | { ok: false; errors: ContactErrors };

/** What the server action returns to the form. */
export type ContactResult =
  | { status: "sent"; email: string }
  | { status: "invalid"; errors: ContactErrors }
  | { status: "failed" };

/** The honeypot field. People never see it, so a value means a bot filled the form. */
export const HONEYPOT_FIELD = "company";

export function readText(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isTopic(value: string): value is Topic {
  return topics.some((topic) => topic === value);
}

function emailError(email: string): string | undefined {
  if (!email) return "I need an email to reply to.";
  const at = email.lastIndexOf("@");
  if (at < 1 || /\s/.test(email)) return "That doesn't look like an email address.";
  const domain = email.slice(at + 1);
  if (!domain) return "That email is missing everything after the @.";
  if (!/\.[^.]{2,}$/.test(domain)) return "That email is missing its ending, like .co.uk";
  return undefined;
}

export function parseContact(form: FormData): ParsedContact {
  // Collapsing whitespace keeps newlines out of the subject line and the reply-to name.
  const name = readText(form, "name").replace(/\s+/g, " ");
  const email = readText(form, "email");
  const topic = readText(form, "topic");
  const message = readText(form, "message");

  const errors: ContactErrors = {};
  if (!name) errors.name = "Tell me what to call you.";
  else if (name.length > NAME_MAX) errors.name = `Keep it under ${NAME_MAX} characters.`;

  const emailProblem = emailError(email);
  if (emailProblem) errors.email = emailProblem;

  if (!message) errors.message = "Write a line or two so I know what you need.";
  else if (message.length > MESSAGE_MAX) errors.message = `Keep it under ${MESSAGE_MAX} characters.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, email, topic: isTopic(topic) ? topic : null, message } };
}
