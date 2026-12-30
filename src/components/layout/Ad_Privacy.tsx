import { link_to } from "@/components/layout/Prose_Page";
import { get_texts } from "@/i18n/get_texts";
import { Language } from "@/i18n/languages";
import { get_ad_units } from "@/lib/adsense";

export default async function Ad_Privacy({ language }: { language: Language }) {
  if (!get_ad_units(process.env)) return null;
  const { t_rich } = await get_texts(language);
  return (
    <p>
      {t_rich("long.ad_privacy", {
        data: link_to("https://policies.google.com/technologies/partner-sites"),
        settings: link_to("https://myadcenter.google.com/"),
      })}
    </p>
  );
}
