import { CamoShell } from "@/components/camo/camo-shell";
import { CompassNav } from "@/components/compass-nav";
import { ContactSection } from "@/components/sections/contact-section";
import { DoneSection } from "@/components/sections/done-section";
import { NowSection } from "@/components/sections/now-section";
import { PortfolioSection } from "@/components/sections/portfolio-section";
import { SiteFooter } from "@/components/sections/site-footer";
import { SkillsSection } from "@/components/sections/skills-section";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <CamoShell nav={<CompassNav />}>
      <main className="flex w-full flex-col pt-7">
        <SiteHeader />
        <NowSection />
        <SkillsSection />
        <DoneSection />
        <PortfolioSection />
        <ContactSection />
        <SiteFooter />
      </main>
    </CamoShell>
  );
}
