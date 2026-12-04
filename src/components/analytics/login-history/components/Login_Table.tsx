"use client";

import { History } from "lucide-react";
import { useMemo, useState } from "react";
import Data_Table from "@/components/analytics/shared/Data_Table";
import { Login_History_Item } from "@/types/TikTok_Data_Schema";
import Filter_Bar from "./Filter_Bar";
import { login_history_table_columns } from "./table-columns";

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
    <div className="w-full min-w-0 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
          <History className="h-5 w-5" />
          Login Events
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
            ({filtered_logins.length} of {login_history.length})
          </span>
        </h4>
      </div>

      <Filter_Bar
        selected_device={selected_device}
        selected_network={selected_network}
        available_devices={available_devices}
        available_networks={available_networks}
        on_device_change={set_selected_device}
        on_network_change={set_selected_network}
        on_clear_filters={clear_all_filters}
        has_active_filters={has_active_filters}
      />

      <Data_Table
        columns={login_history_table_columns}
        rows={filtered_logins}
        caption="Login events"
        initial_sort={{ id: "date", direction: "desc" }}
        summary={`(${filtered_logins.length} total)`}
      />
    </div>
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
