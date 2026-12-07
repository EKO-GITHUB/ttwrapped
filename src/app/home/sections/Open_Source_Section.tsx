import { Bug, ExternalLink, GitFork, Star } from "lucide-react";
import { GitHub_Icon } from "@/components/custom/Brand_Icons";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { Button } from "@/components/ui/button";
import { get_texts } from "@/i18n/get_texts";
import { Language } from "@/i18n/languages";
import Info_Topic from "./Info_Topic";

export default async function Open_Source_Section({ language }: { language: Language }) {
  const { t } = await get_texts(language);

  return (
    <Data_Section_Card
      value="github"
      icon={<GitHub_Icon className="h-6 w-6" />}
      title={t("long.open_source_title")}
    >
      <div className="space-y-6">
        <Info_Topic>
          <p>{t("long.open_source_text")}</p>
        </Info_Topic>

        <Info_Topic title={t("long.open_source_involved_title")}>
          <ul className="space-y-1">
            <li className="flex items-start">
              <Star
                aria-hidden
                className="me-2 mt-1.5 size-4 shrink-0 text-muted-foreground"
              />
              <span>{t("long.open_source_star")}</span>
            </li>
            <li className="flex items-start">
              <GitFork
                aria-hidden
                className="me-2 mt-1.5 size-4 shrink-0 text-muted-foreground"
              />
              <span>{t("long.open_source_fork")}</span>
            </li>
            <li className="flex items-start">
              <Bug
                aria-hidden
                className="me-2 mt-1.5 size-4 shrink-0 text-muted-foreground"
              />
              <span>{t("long.open_source_issues")}</span>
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
              {t("long.open_source_button")}
              <ExternalLink />
            </a>
          </Button>
        </Info_Topic>
      </div>
    </Data_Section_Card>
  );
}
