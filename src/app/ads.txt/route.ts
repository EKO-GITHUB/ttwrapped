import { get_publisher } from "@/lib/adsense";

export const dynamic = "force-static";

/** AdSense needs this during review, before any ad unit can be enabled. */
export function GET() {
  const publisher = get_publisher(process.env);
  if (!publisher) return new Response(null, { status: 404 });
  return new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
