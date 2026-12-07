import { Bug, ExternalLink, GitFork, Star } from "lucide-react";
import { GitHub_Icon } from "@/components/custom/Brand_Icons";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { Button } from "@/components/ui/button";
import Info_Row from "./Info_Row";

export default function Open_Source_Section() {
  return (
    <Data_Section_Card
      value="github"
      icon={<GitHub_Icon className="h-6 w-6" />}
      title="Open Source"
    >
      <div className="space-y-6">
        <Info_Row title="Source Code">
          <p>
            TTWrapped is fully open source. The entire codebase is available for you to explore, learn from, or
            contribute to.
          </p>
        </Info_Row>

        <Info_Row title="Get Involved">
          <ul className="space-y-1">
            <li className="flex items-start">
              <Star
                aria-hidden
                className="mt-1.5 mr-2 size-4 shrink-0 text-muted-foreground"
              />
              <span>Star the repository to show your support</span>
            </li>
            <li className="flex items-start">
              <GitFork
                aria-hidden
                className="mt-1.5 mr-2 size-4 shrink-0 text-muted-foreground"
              />
              <span>Fork and submit pull requests with improvements</span>
            </li>
            <li className="flex items-start">
              <Bug
                aria-hidden
                className="mt-1.5 mr-2 size-4 shrink-0 text-muted-foreground"
              />
              <span>
                Report bugs or request features via GitHub Issues (issues are public, so never include any part of your
                export or screenshots of it)
              </span>
            </li>
          </ul>
          <Button
            asChild
            variant="outline"
            className="text-foreground"
          >
            <a
              href="https://github.com/EKO-GITHUB/ttwrapped"
              target="_blank"
              rel="noopener noreferrer"
            >
              <GitHub_Icon />
              View on GitHub
              <ExternalLink />
            </a>
          </Button>
        </Info_Row>
      </div>
    </Data_Section_Card>
  );
}
