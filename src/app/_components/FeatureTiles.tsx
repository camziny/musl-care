import { CheckCircle2, Handshake, Sparkles } from "lucide-react";

const items = [
  { title: "Verified caregivers", desc: "Every caregiver is vetted for safety and reliability", Icon: CheckCircle2 },
  { title: "Cultural alignment", desc: "Care from professionals who share your values", Icon: Handshake },
  { title: "Easy matching", desc: "A streamlined process designed around your needs", Icon: Sparkles },
];

export function FeatureTiles() {
  return (
    <div className="grid gap-8 sm:grid-cols-3">
      {items.map(({ title, desc, Icon }) => (
        <div key={title}>
          <Icon className="h-5 w-5 text-muted-foreground" strokeWidth={1.75} />
          <h3 className="mt-3 font-medium">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
        </div>
      ))}
    </div>
  );
}
