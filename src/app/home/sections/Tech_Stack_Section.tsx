import { Code } from "lucide-react";
import Icon_Section from "./Icon_Section";

export default function Tech_Stack_Section() {
  return (
    <Icon_Section
      value="tech"
      icon={<Code className="h-6 w-6" />}
      title="Modern Tech Stack"
      bg_color="bg-blue-100"
      icon_color="text-blue-600"
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground/80">Frontend Framework</h4>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                <strong className="text-foreground/80">Next.js 16</strong> with App Router for fast, modern web
                experiences
              </span>
            </li>
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                <strong className="text-foreground/80">React 19</strong> with the new React Compiler for automatic
                performance optimizations
              </span>
            </li>
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                <strong className="text-foreground/80">TypeScript</strong> for type-safe, reliable code
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground/80">Data & Validation</h4>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                <strong className="text-foreground/80">Zod schema validation</strong> ensures your data is parsed
                correctly and securely
              </span>
            </li>
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                <strong className="text-foreground/80">In-browser ZIP extraction</strong> handles TikTok exports without
                server uploads
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground/80">UI & Styling</h4>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                <strong className="text-foreground/80">Tailwind CSS 4</strong> for responsive, modern styling
              </span>
            </li>
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                <strong className="text-foreground/80">Accessible components</strong> built on Radix UI primitives
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground/80">Privacy First</h4>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                <strong className="text-foreground/80">100% client-side analysis</strong> - your TikTok export is never
                uploaded (optional format reports contain only known field names, data types and counts)
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-medium text-foreground/80">Hosting</h4>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-start">
              <span className="mt-0.5 mr-2 text-blue-500">▸</span>
              <span>
                The application is hosted by{" "}
                <a
                  href={"https://vercel.com/"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline underline-offset-4"
                >
                  <strong>Vercel</strong>
                </a>
              </span>
            </li>
          </ul>
        </div>
      </div>
    </Icon_Section>
  );
}
