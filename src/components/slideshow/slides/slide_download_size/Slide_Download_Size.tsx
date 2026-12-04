"use client";

import { Animated_Number } from "@/components/slideshow/Animated_Number";
import { Slide_Context, Slide_Hero, Slide_Label } from "@/components/slideshow/Slide_Text";
import { to_storage_size } from "@/components/slideshow/format_gb";
import { get_download_equivalent } from "@/components/slideshow/slides/slide_download_size/get_download_equivalent";
import { format_decimal } from "@/lib/format";
import { useData_store } from "@/stores/useData_store";

export function Slide_Download_Size() {
  const stats = useData_store((state) => state.stats);
  if (!stats) return null;

  const gb = stats.watch.estimated_download_gb;
  const size = to_storage_size(gb);

  return (
    <>
      <Slide_Label>If You Downloaded It All</Slide_Label>
      <Slide_Hero unit={size.unit}>
        <Animated_Number
          value={Math.round(size.amount * 10)}
          duration={1.8}
          format={format_tenths}
        />
      </Slide_Hero>
      <Slide_Context>{get_download_equivalent(gb)}</Slide_Context>
    </>
  );
}

function format_tenths(tenths: number) {
  return format_decimal(tenths / 10);
}
