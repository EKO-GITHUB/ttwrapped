import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useData_store } from "@/stores/useData_store";

type Slideshow_Validation_Error_Props = {
  /** Parts that are missing or in an unexpected format. */
  affected_areas: string[];
  /** Parts the slides read that the export has empty. */
  empty_areas: string[];
};

export function Slideshow_Validation_Error({ affected_areas, empty_areas }: Slideshow_Validation_Error_Props) {
  const go_to_dashboard = useData_store((state) => state.go_to_dashboard);
  const has_unreadable = affected_areas.length > 0;
  const has_empty = empty_areas.length > 0;

  return (
    <div className="flex grow flex-col items-center justify-center bg-gradient-to-b from-purple-900 via-pink-900 to-red-900 px-4 py-8 text-white">
      <div className="w-full max-w-lg space-y-6 text-center">
        <div className="flex justify-center">
          <AlertCircle className="h-24 w-24 text-white/90" />
        </div>
        <h1 className="text-4xl font-bold sm:text-5xl">Unable to Generate Slideshow</h1>

        <p className="text-lg opacity-90">
          None of the slides could be created, because the parts of your TikTok export they are built from{" "}
          {get_reason(has_unreadable, has_empty)}.
        </p>

        {has_unreadable && (
          <Area_List
            title="Missing or in an unexpected format:"
            areas={affected_areas}
          />
        )}
        {has_empty && (
          <Area_List
            title="Empty in your export:"
            areas={empty_areas}
          />
        )}

        {has_unreadable && (
          <p className="text-base opacity-80">
            This usually means TikTok changed its export format, or the file was modified or is not a TikTok data
            export.
          </p>
        )}
        {has_empty && (
          <p className="text-base opacity-80">
            TikTok leaves a part empty when it has nothing to export for it. If you expected data there, request a new
            export from TikTok.
          </p>
        )}

        <div className="pt-4">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={go_to_dashboard}
            className="focus-visible:outline-white pointer-coarse:h-11"
          >
            View Full Analytics Dashboard
          </Button>
        </div>

        <p className="text-sm opacity-70">The dashboard still shows every part of your export that could be read.</p>
      </div>
    </div>
  );
}

function Area_List({ title, areas }: { title: string; areas: string[] }) {
  return (
    <div className="space-y-3">
      <p className="text-lg opacity-90">{title}</p>
      <ul className="mx-auto max-w-md space-y-3">
        {areas.map((area) => (
          <li
            key={area}
            className="rounded-lg border-2 border-white/30 bg-white/10 p-4 font-semibold backdrop-blur-sm"
          >
            {area}
          </li>
        ))}
      </ul>
    </div>
  );
}

function get_reason(has_unreadable: boolean, has_empty: boolean): string {
  if (has_unreadable && has_empty) return "couldn't be read or are empty";
  return has_empty ? "are empty" : "couldn't be read";
}
