import { PageShell } from "@/components/page-shell";
import { ThemeToggle } from "@/components/theme-toggle";

export default function GraphicsPage() {
  return (
    <PageShell eyebrow="Me" title="Graphics" description="Adjust visual quality and appearance for your device.">
      <ThemeToggle />
    </PageShell>
  );
}
