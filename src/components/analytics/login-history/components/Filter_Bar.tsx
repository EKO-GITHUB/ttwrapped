import { Filter, X } from "lucide-react";
import Filter_Select from "./Filter_Select";

export default function Filter_Bar({
  selected_device,
  selected_network,
  available_devices,
  available_networks,
  on_device_change,
  on_network_change,
  on_clear_filters,
  has_active_filters,
}: {
  selected_device: string;
  selected_network: string;
  available_devices: string[];
  available_networks: string[];
  on_device_change: (value: string) => void;
  on_network_change: (value: string) => void;
  on_clear_filters: () => void;
  has_active_filters: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-muted/50 p-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-foreground/80">
          <Filter className="h-4 w-4" />
          <span className="text-sm font-medium">Filters:</span>
        </div>

        <div className="flex flex-1 items-center gap-3">
          <Filter_Select
            id="device-filter"
            label="Device"
            value={selected_device}
            on_change={on_device_change}
            options={available_devices}
            all_label="All Devices"
          />

          <Filter_Select
            id="network-filter"
            label="Network"
            value={selected_network}
            on_change={on_network_change}
            options={available_networks}
            all_label="All Networks"
          />
        </div>

        {has_active_filters && (
          <button
            onClick={on_clear_filters}
            className="flex items-center gap-1.5 rounded-md bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
          >
            <X className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}
