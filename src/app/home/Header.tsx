import { cn } from "@/lib/utils";

type Header_Props =
  | { variant: "hero" }
  | { variant: "compact"; title: string; description?: string; className?: string };

export default function Header(props: Header_Props) {
  if (props.variant === "compact") {
    return (
      <div className={cn("grid gap-1", props.className)}>
        <h1 className="text-2xl font-semibold text-balance text-foreground">{props.title}</h1>
        {props.description && <p className="text-sm text-muted-foreground">{props.description}</p>}
      </div>
    );
  }

  return (
    <div className="mb-6 grid gap-2 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-balance text-foreground sm:text-5xl">
        Your TikTok year, wrapped
      </h1>
      <p className="text-lg text-muted-foreground">Upload your TikTok data export to view your complete analytics</p>
    </div>
  );
}
