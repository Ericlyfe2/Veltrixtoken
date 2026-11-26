import { cn } from "@/lib/utils";
export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-[1.25rem] border border-border bg-surface shadow-[var(--shadow)]", className)}>{children}</div>;
}
