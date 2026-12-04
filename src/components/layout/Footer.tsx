import { GithubIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  const current_year = new Date().getFullYear();

  return (
    <div className="mx-auto w-full p-4">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-xl backdrop-blur-lg">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex flex-wrap justify-around gap-4 md:contents">
            <Logo />
            <div className="md:order-2">
              <Author_Link />
            </div>
          </div>
          <div className="md:order-1">
            <Features />
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 border-t border-border pt-4 md:flex-row">
          <span className="text-xs text-muted-foreground">© {current_year} TTWrapped. All rights reserved.</span>
          <Legal_Links />
        </div>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <Image
        src="/logo.svg"
        width={40}
        height={40}
        alt="ttwrapped logo"
      />
      <span className="text-lg font-semibold text-foreground/80">TTWrapped</span>
    </div>
  );
}

function Features() {
  return (
    <div className="flex items-center gap-6 text-xs text-muted-foreground sm:text-sm">
      <span>100% open source</span>
      <span>Privacy-first</span>
      <span>Client-side processing</span>
    </div>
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
      <GithubIcon
        className="text-foreground/80"
        size={18}
      />
    </Link>
  );
}

function Legal_Links() {
  return (
    <div className="flex items-center gap-4 text-xs text-foreground underline transition-colors hover:text-foreground/80">
      <Link href="/terms">Terms of Service</Link>
      <Link href="/usage">Usage Guidelines</Link>
    </div>
  );
}
