import { LANGUAGES, Language } from "@/i18n/languages";
import { ADDRESS, OPERATOR } from "@/lib/operator";

export default function Operator_Address({ language }: { language: Language }) {
  const country = new Intl.DisplayNames(LANGUAGES[language].locale, { type: "region" }).of("DE");

  return (
    <address className="not-italic">
      {[OPERATOR, ...ADDRESS].map((line) => (
        <span
          key={line}
          translate="no"
          className="block"
        >
          <bdi>{line}</bdi>
        </span>
      ))}
      <span className="block">{country}</span>
    </address>
  );
}
