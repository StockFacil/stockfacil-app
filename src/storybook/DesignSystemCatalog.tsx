"use client";

import { useState } from "react";
import { Badge, Button, Card, Input, Select, Spinner, Textarea, useToast } from "@/components/ui";

// Living catalog of the Design System (lightweight alternative to Storybook):
// every component with its variants and states, rendered with the real code.

const brandScale = ["50", "100", "300", "400", "500", "600", "700", "800", "900", "950"];

export default function DesignSystemCatalog() {
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  function simulateSave() {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast("Changes saved");
    }, 1200);
  }

  return (
    <div className="space-y-6">
      <Card title="Color tokens">
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {brandScale.map((step) => (
            <div key={step} className="space-y-1 text-center text-xs">
              <div className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-700" style={{ background: `var(--color-brand-${step})` }} />
              <span>brand-{step}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Button">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
          <Button loading={loading} onClick={simulateSave}>
            {loading ? "Saving..." : "Save (loading + toast)"}
          </Button>
        </div>
      </Card>

      <Card title="Badge">
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="success">In stock</Badge>
          <Badge tone="warning">Low stock</Badge>
          <Badge tone="danger">Out of stock</Badge>
          <Badge tone="info">New</Badge>
        </div>
      </Card>

      <Card title="Form fields (label, hint and error states)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Product name" placeholder="Mineral water 500 ml" hint="Shown in the catalog" />
          <Input label="Price" defaultValue="-5" error="Price must be greater than 0" />
          <Select label="Category" defaultValue="">
            <option value="">Select a category</option>
            <option>Beverages</option>
            <option>Snacks</option>
          </Select>
          <Textarea label="Description" placeholder="Optional" />
        </div>
      </Card>

      <Card title="Feedback">
        <div className="flex flex-wrap items-center gap-6">
          <Spinner label="Loading..." />
          <Button variant="secondary" onClick={() => toast("Product created")}>Success toast</Button>
          <Button variant="secondary" onClick={() => toast("Could not connect, check your connection", "error")}>
            Error toast
          </Button>
          <Button variant="secondary" onClick={() => toast("Description suggested: review it", "info")}>Info toast</Button>
        </div>
      </Card>
    </div>
  );
}
