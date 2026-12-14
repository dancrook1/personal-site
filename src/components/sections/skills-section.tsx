import { Section } from "@/components/section";

const skills = [
  ["Languages", "TypeScript, Python, SQL, HTML and CSS."],
  ["Frontend", "Next.js App Router, React 19, Tailwind CSS v4 and shadcn/ui, with Storybook for component work."],
  ["Backend", "Supabase, covering Postgres, auth, storage and row level security. Typed REST APIs and webhooks, validated with Zod."],
  ["ERP", "Odoo module development in Python and XML for manufacturing, quoting, inventory, returns and shipping."],
  ["Payments", "Stripe, GoCardless direct debit, PayPal and Global Payments, with accounting in Xero."],
  ["Integrations", "Microsoft 365 and Teams, DPD, PrintNode, Resend and WooCommerce."],
  ["Delivery", "Vercel, Turborepo and pnpm, with Vitest and Playwright for testing."],
  ["AI tooling", "Agent-assisted development with Claude Code, and MCP servers that give agents access to live business data."],
] as const;

export function SkillsSection() {
  return (
    <Section id="skills" heading="Skills">
      <dl className="text-body">
        {skills.map(([key, value]) => (
          // The design strokes inside the row, so the border takes 1px of top padding.
          <div key={key} className="flex gap-4 py-2.75 not-first:border-t not-first:pt-2.5">
            <dt className="w-30 shrink-0">{key}</dt>
            <dd className="flex-1 text-muted-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
