"use client";

import { Calendar, Mail, Phone, User } from "lucide-react";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { t } from "@/i18n/texts";
import { format_date } from "@/lib/format";
import { get_given_text } from "@/lib/given_text";
import { useData_store } from "@/stores/useData_store";
import Info_Item from "./Info_Item";

export default function Personal_Information() {
  const profile = useData_store((state) => state.profile)!;
  const birth_date = get_given_text(profile["Profile Info"].ProfileMap.birthDate);
  const email_address = get_given_text(profile["Profile Info"].ProfileMap.emailAddress);
  const telephone_number = get_given_text(profile["Profile Info"].ProfileMap.telephoneNumber);
  const inferred_gender = get_given_text(profile["Profile Info"].ProfileMap.inferredGender);

  if (!birth_date && !email_address && !telephone_number && !inferred_gender) return null;

  return (
    <Subsection
      icon={User}
      title={t("account.profile_personal_title")}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {birth_date && (
          <Info_Item
            icon={<Calendar className="h-4 w-4" />}
            label={t("account.profile_birth_date")}
            value={format_date(birth_date, "long")}
          />
        )}
        {email_address && (
          <Info_Item
            icon={<Mail className="h-4 w-4" />}
            label={t("account.profile_email")}
            value={email_address}
          />
        )}
        {telephone_number && (
          <Info_Item
            icon={<Phone className="h-4 w-4" />}
            label={t("account.profile_phone")}
            value={telephone_number}
          />
        )}
        {inferred_gender && (
          <Info_Item
            icon={<User className="h-4 w-4" />}
            label={t("account.profile_inferred_gender")}
            value={inferred_gender}
          />
        )}
      </div>
    </Subsection>
  );
}
