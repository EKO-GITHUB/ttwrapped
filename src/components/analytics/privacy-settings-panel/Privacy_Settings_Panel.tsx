"use client";

import { ShieldCheck } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Content_Filters from "./components/Content_Filters";
import Discoverability_Settings from "./components/Discoverability_Settings";
import Interaction_Settings from "./components/Interaction_Settings";
import Other_Settings from "./components/Other_Settings";
import Privacy_Settings from "./components/Privacy_Settings";

export default function Privacy_Settings_Panel() {
  const app_settings_is_valid = useData_store((state) => state.app_settings_is_valid);

  if (!app_settings_is_valid) {
    return (
      <Data_Section_Card
        value="privacy-settings"
        title={t("account.settings_title")}
        icon={
          <ShieldCheck
            aria-hidden
            className="size-6"
          />
        }
        has_error
      >
        <Empty_State
          variant="parse_error"
          section="App Settings"
        />
      </Data_Section_Card>
    );
  }

  return (
    <Data_Section_Card
      value="privacy-settings"
      title={t("account.settings_title")}
      description={t("account.settings_description")}
      icon={
        <ShieldCheck
          aria-hidden
          className="size-6"
        />
      }
    >
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
        <Privacy_Settings />
        <Interaction_Settings />
        <Discoverability_Settings />
        <Other_Settings />
        <Content_Filters />
      </div>
    </Data_Section_Card>
  );
}
