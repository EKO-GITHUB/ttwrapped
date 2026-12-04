import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useData_store } from "@/stores/useData_store";

export function Slideshow_Validation_Error({ affected_areas }: { affected_areas: string[] }) {
  const go_to_dashboard = useData_store((state) => state.go_to_dashboard);

  return (
    <div className="flex grow flex-col items-center justify-center bg-gradient-to-b from-purple-900 via-pink-900 to-red-900 px-4 py-8 text-white">
      <div className="w-full max-w-lg space-y-6 text-center">
        <div className="flex justify-center">
          <AlertCircle className="h-24 w-24 text-white/90" />
        </div>
        <h1 className="text-4xl font-bold sm:text-5xl">Unable to Generate Slideshow</h1>

        <p className="text-lg opacity-90">
          None of the slides could be created, because the parts of your TikTok export they are built from couldn&apos;t
          be read. These parts are missing or in an unexpected format:
        </p>

        <div className="mx-auto max-w-md space-y-3">
          {affected_areas.map((area) => (
            <div
              key={area}
              className="rounded-lg border-2 border-white/30 bg-white/10 p-4 font-semibold backdrop-blur-sm"
            >
              {area}
            </div>
          ))}
        </div>

        <p className="text-base opacity-80">
          This usually means TikTok changed its export format, or the file was modified or is not a TikTok data export.
        </p>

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
