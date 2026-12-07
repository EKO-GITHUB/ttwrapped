import Operator_Address from "@/components/layout/Operator_Address";
import { Text_Page, email_link } from "@/components/layout/Prose_Page";
import { get_texts } from "@/i18n/get_texts";
import { Language } from "@/i18n/languages";
import { EMAIL } from "@/lib/operator";

export default async function Impressum_Page({ language }: { language: Language }) {
  const { t, t_rich } = await get_texts(language);

  return (
    <Text_Page
      language={language}
      title={t("page.footer_impressum")}
      lead={<p className="text-sm text-muted-foreground">{t("long.impressum_law")}</p>}
    >
      <div className="space-y-4">
        <Operator_Address language={language} />
        <p>{t_rich("long.impressum_email", { email_link, email: EMAIL })}</p>
      </div>
    </Text_Page>
  );
}
