import { Check, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { t } from "@/i18n/texts";
import { describe_audience, find_audience } from "@/lib/dashboard/audience";

const ON_VALUES = new Set(["enabled", "on", "yes", "true"]);
const OFF_VALUES = new Set(["disabled", "off", "no", "false"]);
const NOT_SET_VALUES = new Set(["n/a", "na", "none", ""]);

/** A list of settings: one bordered list with a divider per row, capped so labels stay close to their values. */
export default function Setting_List({ children }: { children: ReactNode }) {
  return <dl className="max-w-3xl divide-y divide-border rounded-lg border border-border">{children}</dl>;
}

/** One setting: its label and its value ("On", "Off", "Not set", "Friends" or TikTok's own word in sentence case). */
export function Setting_Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-3">
      <dt className="min-w-0 flex-1 text-sm text-foreground">{label}</dt>
      <dd className="max-w-[50%] text-end text-sm font-semibold text-foreground">
        <Setting_Value value={value} />
      </dd>
    </div>
  );
}

function Setting_Value({ value }: { value: string }) {
  const normalized = value.trim().toLowerCase();

  if (ON_VALUES.has(normalized)) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Check
          aria-hidden
          className="size-4 self-center text-success"
        />
        {t("shared.setting_on")}
      </span>
    );
  }

  if (OFF_VALUES.has(normalized)) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Minus
          aria-hidden
          className="size-4 self-center text-muted-foreground"
        />
        {t("shared.setting_off")}
      </span>
    );
  }

  if (NOT_SET_VALUES.has(normalized)) {
    return <span className="font-normal text-muted-foreground">{t("shared.setting_not_set")}</span>;
  }

  const audience = find_audience(value);
  return audience ? describe_audience(audience) : format_setting_value(value);
}

function format_setting_value(value: string) {
  const trimmed = value.trim();
  if (/^\d+P$/.test(trimmed)) return trimmed.toLowerCase();
  return trimmed
    .split(" ")
    .map((word, index) => (index === 0 ? capitalize(word) : lower_title_case(word)))
    .join(" ");
}

function capitalize(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function lower_title_case(word: string) {
  return /^[A-Z][a-z]+$/.test(word) ? word.toLowerCase() : word;
}
