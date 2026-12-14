import { Section } from "@/components/section";

const groups = [
  {
    label: "At Wired2Fire",
    items: [
      "Rebuilt wired2fire.co.uk off WooCommerce as a Next.js 15 monorepo.",
      "Wired the PC configurator to Odoo, so compatibility and the final price are checked server side.",
      "Wrote more than twenty Odoo modules, covering repairs and RMA, stock takes, DPD labels and direct printing.",
      "Replaced a shared inbox with an in-house helpdesk on Microsoft 365 mailboxes.",
      "Put a bot in Teams that answers sales and stock questions straight from Odoo.",
      "Turned nine product photos and six camera moves into a scroll-driven laptop tour.",
    ],
  },
  {
    label: "For Universal Export Storage",
    items: [
      "Built the Dorking Self Store site, with sizes, prices and free units pulled live from the backend.",
      "Rebranded it for Redhill Self Store, with its own catalogue and local area pages.",
      "Wrote the management backend behind both. Units, customers and online booking, with card payments and direct debits kept separate for each company.",
    ],
  },
] as const;

export function DoneSection() {
  return (
    <Section id="done" heading="Things I've done">
      <div className="flex flex-col gap-7">
        {groups.map((group) => (
          <div key={group.label} className="flex flex-col gap-3.5">
            <h3 className="font-mono text-caption text-tint">{group.label}</h3>
            <ul className="flex flex-col gap-3.5 text-body">
              {group.items.map((item) => (
                <li key={item} className="flex gap-3.5">
                  <span aria-hidden className="text-faint">
                    –
                  </span>
                  <span className="flex-1 text-muted-foreground">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
