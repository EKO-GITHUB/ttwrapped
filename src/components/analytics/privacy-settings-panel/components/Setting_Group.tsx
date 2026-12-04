import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import Setting_List from "@/components/analytics/shared/Setting_Row";
import { Subsection } from "@/components/analytics/shared/Subsection_Heading";

export default function Setting_Group({
  title,
  icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Subsection
      icon={icon}
      title={title}
      className="content-start"
    >
      <Setting_List>{children}</Setting_List>
    </Subsection>
  );
}
