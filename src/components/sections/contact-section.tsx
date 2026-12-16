import { Section } from "@/components/section";
import { ContactForm } from "@/components/sections/contact-form";

export function ContactSection() {
  return (
    <Section id="contact" heading="Contact">
      <ContactForm />
    </Section>
  );
}
