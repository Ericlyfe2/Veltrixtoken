import Link from "next/link";
import { cn } from "@/lib/utils";
type Props = React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; variant?: "primary"|"secondary"|"ghost"; size?: "md"|"lg"; };
export function ButtonLink({ href, className, variant="primary", size="md", ...props }: Props) {
  return <Link href={href} className={cn("inline-flex items-center justify-center rounded-full font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50", variant==="primary" && "bg-primary text-white hover:bg-primary-deep shadow-[0_10px_24px_rgba(181,18,27,0.25)]", variant==="secondary" && "border border-border bg-surface text-text hover:border-primary/30 hover:text-primary", variant==="ghost" && "text-text hover:text-primary", size==="md"?"px-5 py-3 text-sm":"px-6 py-3.5 text-base", className)} {...props} />;
}
