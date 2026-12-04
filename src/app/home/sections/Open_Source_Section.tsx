import { Bug, ExternalLink, GitFork, Star } from "lucide-react";
import { GitHub_Icon } from "@/components/custom/Brand_Icons";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { Button } from "@/components/ui/button";

export default function Open_Source_Section() {
  return (
    <Data_Section_Card
      value="github"
      icon={<GitHub_Icon className="h-6 w-6" />}
      title="Open Source"
    >
      <div className="space-y-4">
        <p className="max-w-prose text-base/7 text-muted-foreground">
          TTWrapped is fully open source. The entire codebase is available for you to explore, learn from, or contribute
          to.
        </p>

        <div className="space-y-2">
          <h3 className="text-sm font-medium text-foreground/80">Get Involved</h3>
          <ul className="max-w-prose space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-start">
              <Star
                aria-hidden
                className="mt-0.5 mr-2 size-4 shrink-0 text-muted-foreground"
              />
              <span>Star the repository to show your support</span>
            </li>
            <li className="flex items-start">
              <GitFork
                aria-hidden
                className="mt-0.5 mr-2 size-4 shrink-0 text-muted-foreground"
              />
              <span>Fork and submit pull requests with improvements</span>
            </li>
            <li className="flex items-start">
              <Bug
                aria-hidden
                className="mt-0.5 mr-2 size-4 shrink-0 text-muted-foreground"
              />
              <span>
                Report bugs or request features via GitHub Issues (issues are public, so never include any part of your
                export or screenshots of it)
              </span>
            </li>
          </ul>
        </div>

        <div className={"flex justify-center"}>
          <Button
            asChild
            variant="outline"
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
        </div>
      </div>
    </Data_Section_Card>
  );
}
