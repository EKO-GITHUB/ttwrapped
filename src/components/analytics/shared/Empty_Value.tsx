import { cn } from "@/lib/utils";

export default function Empty_Value({ label, className }: { label: string; className?: string }) {
  return <span className={cn("text-muted-foreground", className)}>{label}</span>;
}
