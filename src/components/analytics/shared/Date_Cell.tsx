import { TooltipProvider } from "@radix-ui/react-tooltip";
import Date_Display from "@/components/custom/Date_Display";
import { Tooltip, Tooltip_Content, Tooltip_Trigger } from "@/components/ui/tooltip";

export default function Date_Cell({ date }: { date: string }) {
  const formatted_date = new Date(date).toLocaleString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });

  return (
    <TooltipProvider>
      <Tooltip delayDuration={200}>
        <Tooltip_Trigger asChild>
          <div className="max-w-max cursor-help">
            <Date_Display
              date={date}
              format="relative"
              className="text-xs text-gray-500 underline decoration-dashed dark:text-gray-400"
            />
          </div>
        </Tooltip_Trigger>
        <Tooltip_Content>
          <p>{formatted_date}</p>
        </Tooltip_Content>
      </Tooltip>
    </TooltipProvider>
  );
}

export function date_sort_value(date: string): number {
  const time = new Date(date).getTime();
  return Number.isNaN(time) ? 0 : time;
}
