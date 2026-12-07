"use client";

import { History } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import Filter_Bar, { Filter_Select } from "@/components/analytics/shared/Filter_Bar";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { get_locale, t } from "@/i18n/texts";
import { Login_History_Item } from "@/types/App_Data_Schema";
import { login_history_csv_columns, login_history_table_columns } from "./table-columns";

export default function Login_Table({ login_history }: { login_history: Login_History_Item[] }) {
  const [selected_device, set_selected_device] = useState<string>("all");
  const [selected_network, set_selected_network] = useState<string>("all");

  const available_devices = useMemo(
    () => calculate_available_devices(login_history, selected_network),
    [login_history, selected_network],
  );

  const available_networks = useMemo(
    () => calculate_available_networks(login_history, selected_device),
    [login_history, selected_device],
  );

  const filtered_logins = useMemo(
    () => apply_filters(login_history, selected_device, selected_network),
    [login_history, selected_device, selected_network],
  );

  const has_active_filters = selected_device !== "all" || selected_network !== "all";

  const clear_all_filters = () => {
    set_selected_device("all");
    set_selected_network("all");
  };

  return (
    <Subsection
      icon={History}
      title={t("account.logins_table_title")}
      count={login_history.length}
    >
      <Filter_Bar
        has_active_filters={has_active_filters}
        on_clear_filters={clear_all_filters}
      >
        <Filter_Select
          label={t("account.logins_table_device")}
          value={selected_device}
          on_change={set_selected_device}
          options={available_devices}
          all_label={t("account.logins_filter_all_devices")}
        />
        <Filter_Select
          label={t("account.logins_table_network")}
          value={selected_network}
          on_change={set_selected_network}
          options={available_networks}
          all_label={t("account.logins_filter_all_networks")}
        />
      </Filter_Bar>

      <Data_Table
        columns={login_history_table_columns}
        rows={filtered_logins}
        caption={t("account.logins_table_title")}
        initial_sort={{ id: "date", direction: "desc" }}
        summary={has_active_filters ? t("shared.table_filtered_from", { total: login_history.length }) : undefined}
        sticky_first_column
        csv={{ file_name: "tiktok_logins", columns: login_history_csv_columns }}
      />
    </Subsection>
  );
}

function calculate_available_devices(login_history: Login_History_Item[], selected_network: string) {
  const filtered_logins =
    selected_network === "all"
      ? login_history
      : login_history.filter((login) => login.NetworkType === selected_network);

  const devices = new Set(
    filtered_logins
      .map((login) => `${login.DeviceModel} (${login.DeviceSystem})`)
      .filter((device) => device && device.trim() !== " ()" && device.trim() !== ""),
  );
  return Array.from(devices).sort((a, b) => a.localeCompare(b, get_locale()));
}

function calculate_available_networks(login_history: Login_History_Item[], selected_device: string) {
  const filtered_logins =
    selected_device === "all"
      ? login_history
      : login_history.filter((login) => `${login.DeviceModel} (${login.DeviceSystem})` === selected_device);

  const networks = new Set(
    filtered_logins.map((login) => login.NetworkType).filter((network) => network && network.trim() !== ""),
  );
  return Array.from(networks).sort((a, b) => a.localeCompare(b, get_locale()));
}

function apply_filters(login_history: Login_History_Item[], selected_device: string, selected_network: string) {
  let filtered = login_history;

  if (selected_device !== "all") {
    filtered = filtered.filter((login) => `${login.DeviceModel} (${login.DeviceSystem})` === selected_device);
  }

  if (selected_network !== "all") {
    filtered = filtered.filter((login) => login.NetworkType === selected_network);
  }

  return filtered;
}
