import { Code } from "lucide-react";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import Info_Row from "./Info_Row";

export default function Tech_Stack_Section() {
  return (
    <Data_Section_Card
      value="tech"
      icon={<Code className="h-6 w-6" />}
      title="Modern Tech Stack"
    >
      <div className="space-y-6">
        <Info_Row title="Frontend Framework">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">Next.js 16</strong> with App Router for fast, modern web experiences
            </li>
            <li>
              <strong className="text-foreground">React 19</strong> with the new React Compiler for automatic
              performance optimizations
            </li>
            <li>
              <strong className="text-foreground">TypeScript</strong> for type-safe, reliable code
            </li>
          </ul>
        </Info_Row>

        <Info_Row title="Data & Validation">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">Zod schema validation</strong> ensures your data is parsed correctly
              and securely
            </li>
            <li>
              <strong className="text-foreground">In-browser ZIP extraction</strong> handles TikTok exports without
              server uploads
            </li>
          </ul>
        </Info_Row>

        <Info_Row title="UI & Styling">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">Tailwind CSS 4</strong> for responsive, modern styling
            </li>
            <li>
              <strong className="text-foreground">Accessible components</strong> built on Radix UI primitives
            </li>
          </ul>
        </Info_Row>

        <Info_Row title="Privacy First">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">100% client-side analysis</strong> - your TikTok export is never
              uploaded (optional format reports contain only field names, data types and counts)
            </li>
          </ul>
        </Info_Row>

        <Info_Row title="Hosting">
          <ul className="list-disc space-y-1 pl-5">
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
        </Info_Row>
      </div>
    </Data_Section_Card>
  );
}
