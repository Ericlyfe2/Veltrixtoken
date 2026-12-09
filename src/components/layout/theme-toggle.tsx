"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle, mounted } = useTheme();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark theme"
      className={cn("grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface text-text-muted transition hover:border-primary/40 hover:text-primary", className)}
    >
      {mounted && theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
