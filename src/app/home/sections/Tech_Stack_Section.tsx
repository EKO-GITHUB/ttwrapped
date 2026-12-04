import { Code } from "lucide-react";
import Data_Section_Card from "@/components/layout/Data_Section_Card";

export default function Tech_Stack_Section() {
  return (
    <Data_Section_Card
      value="tech"
      icon={<Code className="h-6 w-6" />}
      title="Modern Tech Stack"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-foreground/80">Frontend Framework</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
            <li>
              <strong className="text-foreground/80">Next.js 16</strong> with App Router for fast, modern web
              experiences
            </li>
            <li>
              <strong className="text-foreground/80">React 19</strong> with the new React Compiler for automatic
              performance optimizations
            </li>
            <li>
              <strong className="text-foreground/80">TypeScript</strong> for type-safe, reliable code
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-foreground/80">Data & Validation</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
            <li>
              <strong className="text-foreground/80">Zod schema validation</strong> ensures your data is parsed
              correctly and securely
            </li>
            <li>
              <strong className="text-foreground/80">In-browser ZIP extraction</strong> handles TikTok exports without
              server uploads
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-foreground/80">UI & Styling</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
            <li>
              <strong className="text-foreground/80">Tailwind CSS 4</strong> for responsive, modern styling
            </li>
            <li>
              <strong className="text-foreground/80">Accessible components</strong> built on Radix UI primitives
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-foreground/80">Privacy First</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
            <li>
              <strong className="text-foreground/80">100% client-side analysis</strong> - your TikTok export is never
              uploaded (optional format reports contain only known field names, data types and counts)
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-foreground/80">Hosting</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground marker:text-muted-foreground">
            <li>
              The application is hosted by{" "}
              <a
                href={"https://vercel.com/"}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-4"
              >
                <strong>Vercel</strong>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </Data_Section_Card>
  );
}
