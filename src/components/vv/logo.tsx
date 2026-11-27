import { AudioLines } from "lucide-react";
export function Logo({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground"><AudioLines className="size-5" /></span>
      <span className={compact ? "text-base font-bold tracking-tight text-foreground" : "text-lg font-bold tracking-tight text-foreground"}>Vita<span className="text-primary">Voice</span></span>
    </div>
  );
}
