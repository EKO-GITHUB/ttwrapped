import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { GitHub_Icon } from "@/components/custom/Brand_Icons";
import { cn, page_container } from "@/lib/utils";

const FEATURES = ["100% open source", "Privacy-first", "Client-side processing"];

const legal_link_class = "inline-flex min-h-11 items-center underline transition-colors hover:text-foreground/80";

export default function Footer() {
  const current_year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-border">
      <div className={cn(page_container, "flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between")}>
        <div className="flex flex-col gap-3">
          <Logo />
          <Features />
        </div>
        <div className="flex flex-col items-start gap-3 md:items-end">
          <Author_Link />
          <Legal_Links />
          <p className="text-xs text-muted-foreground">© {current_year} TTWrapped. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <Image
        src="/logo.svg"
        width={28}
        height={28}
        alt="ttwrapped logo"
      />
      <span className="text-lg font-semibold text-foreground/80">TTWrapped</span>
    </div>
  );
}

function Features() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {FEATURES.map((feature) => (
        <li
          key={feature}
          className="flex items-center gap-1.5"
        >
          <Check
            aria-hidden
            className="size-4 shrink-0"
          />
          {feature}
        </li>
      ))}
    </ul>
  );
}

function Author_Link() {
  return (
    <Link
      className="flex items-center gap-3 rounded-xl bg-muted/50 p-2.5 transition-colors duration-150 hover:bg-muted"
      href="https://github.com/EKO-GITHUB"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Image
        className="rounded-full border-2 border-background"
        width={28}
        height={28}
        src="https://avatars.githubusercontent.com/u/25434461?v=4"
        alt="Murad Tochiev profile"
      />
      <div className="hidden text-left md:block">
        <div className="text-sm font-semibold">Murad Tochiev</div>
        <div className="text-xs text-muted-foreground">@EKO-GITHUB</div>
      </div>
      <GitHub_Icon className="size-4.5 text-foreground/80" />
    </Link>
  );
}

function Legal_Links() {
  return (
    <div className="flex items-center gap-4 text-sm text-foreground">
      <Link
        href="/terms"
        className={legal_link_class}
      >
        Terms of Service
      </Link>
      <Link
        href="/usage"
        className={legal_link_class}
      >
        Usage Guidelines
      </Link>
    </div>
  );
}
