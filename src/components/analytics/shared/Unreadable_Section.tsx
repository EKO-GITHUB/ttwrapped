import type { LucideIcon } from "lucide-react";
import Empty_State from "@/components/custom/Empty_State";
import Data_Section_Card from "@/components/layout/Data_Section_Card";

/** The card of a section whose part of the export, "Your Activity", couldn't be read. */
export default function Unreadable_Section({
  value,
  title,
  icon: Icon,
}: {
  value: string;
  title: string;
  icon: LucideIcon;
}) {
  return (
    <Data_Section_Card
      value={value}
      title={title}
      icon={<Icon className="size-6" />}
      has_error
    >
      <Empty_State
        variant="parse_error"
        section="Your Activity"
      />
    </Data_Section_Card>
  );
}
