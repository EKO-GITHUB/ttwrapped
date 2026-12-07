import { get_texts } from "@/i18n/get_texts";
import { Language } from "@/i18n/languages";

export async function Disclaimer({ language }: { language: Language }) {
  const { t } = await get_texts(language);

  return (
    <div className="rounded-lg bg-muted/40 p-4">
      <p className="text-center text-sm text-muted-foreground">{t("long.disclaimer")}</p>
    </div>
  );
}
