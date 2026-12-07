"use client";

import { User } from "lucide-react";
import { Section_Body } from "@/components/analytics/shared/Subsection_Heading";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import AI_Profile from "./components/AI_Profile";
import Connected_Accounts from "./components/Connected_Accounts";
import Personal_Information from "./components/Personal_Information";
import Platform_Connections from "./components/Platform_Connections";
import Profile_Header from "./components/Profile_Header";

export default function Profile_Overview() {
  const profile_is_valid = useData_store((state) => state.profile_is_valid);

  if (!profile_is_valid) {
    return (
      <Data_Section_Card
        value="profile"
        title={t("account.profile_title")}
        icon={<User className="h-6 w-6" />}
        has_error
      >
        <Empty_State
          variant="parse_error"
          section="Profile"
        />
      </Data_Section_Card>
    );
  }

  return (
    <Data_Section_Card
      value="profile"
      title={t("account.profile_title")}
      description={t("account.profile_description")}
      icon={<User className="h-6 w-6" />}
    >
      <Section_Body>
        <Profile_Header />
        <Personal_Information />
        <Connected_Accounts />
        <Platform_Connections />
        <AI_Profile />
      </Section_Body>
    </Data_Section_Card>
  );
}
