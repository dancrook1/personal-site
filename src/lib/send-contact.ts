"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";

import { HONEYPOT_FIELD, parseContact, readText, type ContactResult } from "@/lib/contact";

export async function sendContact(form: FormData): Promise<ContactResult> {
  const parsed = parseContact(form);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors };
  const { name, email, topic, message } = parsed.value;

  // Tell the bot it worked so it moves on, and send nothing.
  if (readText(form, HONEYPOT_FIELD)) return { status: "sent", email };

  const { env } = await getCloudflareContext({ async: true });
  try {
    await env.CONTACT_EMAIL.send({
      from: { name: "Contact form", email: env.CONTACT_FROM },
      to: env.CONTACT_TO,
      replyTo: { name, email },
      subject: topic ? `${topic}: message from ${name}` : `Message from ${name}`,
      text: [`From: ${name} <${email}>`, `Topic: ${topic ?? "Not given"}`, "", message].join("\n"),
    });
    return { status: "sent", email };
  } catch (error) {
    console.error("Contact form email failed", error);
    return { status: "failed" };
  }
}
