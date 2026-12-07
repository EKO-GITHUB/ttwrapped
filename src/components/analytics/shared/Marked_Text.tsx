import { split_at_matches } from "@/lib/dashboard/find_text";

/** A text with every match of the query marked. */
export default function Marked_Text({ text, query }: { text: string; query: string }) {
  return split_at_matches(text, query).map((part, index) =>
    index % 2 === 1 ? (
      <mark
        key={index}
        className="rounded-xs bg-warning-subtle text-inherit ring-1 ring-warning/30"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
