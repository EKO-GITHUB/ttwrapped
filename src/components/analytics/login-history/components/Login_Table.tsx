"use client";

import { History } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import Filter_Bar, { Filter_Select } from "@/components/analytics/shared/Filter_Bar";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";
import { format_count } from "@/lib/format";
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
      title="Login events"
      count={login_history.length}
    >
      <Filter_Bar
        has_active_filters={has_active_filters}
        on_clear_filters={clear_all_filters}
      >
        <Filter_Select
          label="Device"
          value={selected_device}
          on_change={set_selected_device}
          options={available_devices}
          all_label="All devices"
        />
        <Filter_Select
          label="Network"
          value={selected_network}
          on_change={set_selected_network}
          options={available_networks}
          all_label="All networks"
        />
      </Filter_Bar>

      <Data_Table
        columns={login_history_table_columns}
        rows={filtered_logins}
        caption="Login events"
        initial_sort={{ id: "date", direction: "desc" }}
        summary={has_active_filters ? `(filtered from ${format_count(login_history.length)})` : undefined}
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
  return Array.from(devices).sort();
}

function calculate_available_networks(login_history: Login_History_Item[], selected_device: string) {
  const filtered_logins =
    selected_device === "all"
      ? login_history
      : login_history.filter((login) => `${login.DeviceModel} (${login.DeviceSystem})` === selected_device);

  const networks = new Set(
    filtered_logins.map((login) => login.NetworkType).filter((network) => network && network.trim() !== ""),
  );
  return Array.from(networks).sort();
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
