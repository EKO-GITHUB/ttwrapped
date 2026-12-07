import { CalendarDays, LogIn } from "lucide-react";
import { Section_Body, Subsection } from "@/components/analytics/shared/Subsection_Heading";
import Activity_Map from "@/components/custom/Activity_Map";
import Data_Section_Card from "@/components/layout/Data_Section_Card";
import { t } from "@/i18n/texts";
import { useData_store } from "@/stores/useData_store";
import Analytics_Section from "./components/Analytics_Section";
import Empty_Login_History from "./components/Empty_Login_History";
import Login_Table from "./components/Login_Table";

export default function Login_History() {
  const your_activity_is_valid = useData_store((state) => state.your_activity_is_valid);
  const your_activity = useData_store((state) => state.your_activity)!;

  if (!your_activity_is_valid) return <Empty_Login_History />;

  const login_history = your_activity["Login History"].LoginHistoryList;

  return (
    <Data_Section_Card
      value="login-history"
      title={t("account.logins_title")}
      description={t("account.logins_description")}
      icon={
        <LogIn
          aria-hidden
          className="size-6"
        />
      }
      badge={t("account.logins_count", { count: login_history.length })}
    >
      <Section_Body>
        <Analytics_Section login_history={login_history} />
        <Subsection
          icon={CalendarDays}
          title={t("account.logins_per_day_title")}
        >
          <Activity_Map
            data={login_history}
            date_field="Date"
            title={t("account.logins_per_day_title")}
            describe_count={(count) => t("account.logins_count", { count })}
          />
        </Subsection>
        <Login_Table login_history={login_history} />
      </Section_Body>
    </Data_Section_Card>
  );
}
