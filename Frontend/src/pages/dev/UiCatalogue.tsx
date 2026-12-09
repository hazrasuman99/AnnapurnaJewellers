import { useEffect, useState } from "react";
import {
  Badge, Button, Card, Chip, CloseButton, EmptyState, IconButton, Input, ListRow,
  PriceTag, Select, Sheet, Skeleton, StickyActionBar, useToast,
} from "../../components/ui";
import { EXPERIENCE_MODES, type ExperienceMode } from "../../design/themes";
import { useExperience } from "../../contexts/ExperienceContext";

/**
 * /dev/ui — every UI-kit component in the selected theme. Development only.
 * Resize the browser (or use device mode) to check 375 px and desktop layouts.
 */
export default function UiCatalogue() {
  const { mode } = useExperience();
  const [preview, setPreview] = useState<ExperienceMode>(mode);
  const [sheet, setSheet] = useState(false);
  const [chip, setChip] = useState("Wedding");
  const toast = useToast();

  // Preview a theme locally (not published); restore the live one on leave
  useEffect(() => {
    document.documentElement.setAttribute("data-experience", preview);
  }, [preview]);
  useEffect(() => () => document.documentElement.setAttribute("data-experience", mode), [mode]);

  return (
    <div className="bg-page text-ink min-h-screen pb-32">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-8">
        <header className="space-y-3">
          <h1 className="text-2xl font-semibold">UI kit</h1>
          <p className="text-sm text-ink-muted">Components from <code>src/components/ui</code>, styled only by design tokens.</p>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
            {EXPERIENCE_MODES.map((m) => (
              <Chip key={m.value} selected={preview === m.value} onClick={() => setPreview(m.value)}>{m.label}</Chip>
            ))}
          </div>
        </header>

        <Section title="Buttons">
          <div className="flex flex-wrap gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Delete</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
          </div>
          <Button block size="lg">Add to Cart (block, lg)</Button>
          <div className="flex items-center gap-2">
            <IconButton label="Search" icon="🔍" />
            <IconButton label="Cart" icon="🛒" badge={3} variant="soft" />
            <IconButton label="Wishlist" icon="♡" />
            <CloseButton placement="inline" onClick={() => {}} />
          </div>
        </Section>

        <Section title="Form controls">
          <Input label="Full name" placeholder="Priya Sharma" />
          <Input label="PIN code" inputMode="numeric" hint="City and state fill in automatically" />
          <Input label="Phone" error="Enter a 10-digit mobile number" defaultValue="98300" />
          <Select label="Purity" options={[{ value: "22k", label: "22K" }, { value: "18k", label: "18K" }]} />
          <div className="flex gap-2 overflow-x-auto -mx-4 px-4">
            {["Wedding", "Daily Wear", "Gifting", "Festive"].map((c) => (
              <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>{c}</Chip>
            ))}
          </div>
        </Section>

        <Section title="Display">
          <div className="flex flex-wrap gap-2">
            <Badge>Neutral</Badge><Badge tone="accent">Best Loved</Badge><Badge tone="success">Delivered</Badge>
            <Badge tone="warning">Pending</Badge><Badge tone="danger">Failed</Badge><Badge tone="info">Shipped</Badge>
          </div>
          <PriceTag amount={138357.14} inclGst size="lg" />
          <PriceTag amount={23278.72} compareAt={25999} />
          <Card>
            <p className="font-medium">Card</p>
            <p className="text-sm text-ink-muted">Surface for grouped content.</p>
          </Card>
          <Card padded={false} className="divide-y divide-line overflow-hidden">
            <ListRow leading="📦" title="My orders" subtitle="2 active" to="/account/orders" />
            <ListRow leading="📍" title="Addresses" to="/account/addresses" />
            <ListRow leading="🪙" title="Gold scheme" trailing={<Badge tone="success">Active</Badge>} onClick={() => {}} />
          </Card>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="h-4 w-3/4" rounded="control" /></div>
            <div className="space-y-2"><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="h-4 w-1/2" rounded="control" /></div>
          </div>
          <Card><EmptyState icon="🛍️" title="Your bag is empty" message="Pieces you add will appear here." action={<Button size="sm">Explore collection</Button>} /></Card>
        </Section>

        <Section title="Overlays and feedback">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setSheet(true)}>Open sheet</Button>
            <Button variant="secondary" onClick={() => toast.success("Added to cart")}>Success toast</Button>
            <Button variant="secondary" onClick={() => toast.error("Payment failed. Please try again.")}>Error toast</Button>
          </div>
        </Section>
      </div>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Filters" footer={<Button block onClick={() => setSheet(false)}>Show 8 results</Button>}>
        <div className="space-y-4">
          <Select label="Metal" options={[{ value: "gold", label: "Gold" }, { value: "silver", label: "Silver" }]} />
          <Input label="Max price (₹)" inputMode="numeric" />
          <p className="text-sm text-ink-muted">Swipe down on the handle, tap outside, press Escape or use × to close.</p>
        </div>
      </Sheet>

      <StickyActionBar alwaysVisible>
        <PriceTag amount={34147.89} inclGst />
        <Button className="ml-auto">Add to Cart</Button>
      </StickyActionBar>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-muted">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
