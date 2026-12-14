import { Section } from "@/components/section";
import { cn } from "@/lib/utils";

type Role = {
  name: string;
  /** Mono tag beside the name, e.g. "client work". */
  tag?: string;
  /** The filled tint dot marks the main job. Others get a hollow ring. */
  current: boolean;
  detail: string;
  domains: readonly string[];
};

const roles: readonly Role[] = [
  {
    name: "Wired2Fire",
    current: true,
    detail:
      "Custom gaming PCs, built to order in the UK. As general manager I set the direction for retail and design the products. The rest of the time I fix whichever system is slowest, then automate it. Most of the company crosses my desk at some point.",
    domains: ["wired2fire.co.uk"],
  },
  {
    name: "Universal Export Storage",
    tag: "client work",
    current: false,
    detail:
      "A full website redesign for a self-storage company with two sites in Surrey, Dorking and Redhill. Behind the sites I rebuilt how they bill and take payment, so direct debits collect themselves and units get allocated without anyone keying it in. The brief was to give the staff their time back.",
    domains: ["dorkingselfstore.co.uk", "redhillselfstore.co.uk"],
  },
];

export function NowSection() {
  return (
    <Section id="now" heading="Now" className="gap-6.5">
      {roles.map((role) => (
        <article key={role.name} className="flex gap-4">
          <div className="pt-2">
            <span
              aria-hidden
              className={cn(
                "block size-2.25",
                role.current ? "bg-tint" : "border border-faint",
              )}
            />
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="flex items-center gap-2.5">
              <h3 className="text-title font-medium">{role.name}</h3>
              {role.tag && <span className="font-mono text-caption text-faint">{role.tag}</span>}
            </div>
            <p className="text-body text-muted-foreground">{role.detail}</p>
            <ul className="flex flex-wrap gap-x-5 font-mono text-label leading-relaxed">
              {role.domains.map((domain) => (
                <li key={domain}>
                  <a
                    href={`https://${domain}`}
                    target="_blank"
                    rel="noreferrer"
                    className="group link-underline"
                  >
                    {domain}{" "}
                    <span
                      aria-hidden
                      className="inline-block transition-transform duration-200 ease-out-quint motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                    >
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </Section>
  );
}
