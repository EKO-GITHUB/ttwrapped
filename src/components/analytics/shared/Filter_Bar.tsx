"use client";

import { X } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { t } from "@/i18n/texts";

/**
 * A row of labelled filters above a table. It wraps instead of scrolling, so every filter stays visible on phones,
 * and offers "Clear filters" only while a filter is active.
 */
export default function Filter_Bar({
  children,
  has_active_filters,
  on_clear_filters,
}: {
  children: ReactNode;
  has_active_filters: boolean;
  on_clear_filters: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      {children}
      {has_active_filters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={on_clear_filters}
          className="h-10 md:h-9"
        >
          <X aria-hidden />
          {t("shared.filters_clear")}
        </Button>
      )}
    </div>
  );
}

/**
 * One filter: a visible label above a select whose first option ("All …") turns the filter off. `format_option` turns
 * a raw value into the text shown for it (an export code into words).
 */
export function Filter_Select({
  label,
  value,
  on_change,
  options,
  all_label,
  format_option,
}: {
  label: string;
  value: string;
  on_change: (value: string) => void;
  options: string[];
  all_label: string;
  format_option?: (option: string) => string;
}) {
  const id = useId();

  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto">
      <label
        htmlFor={id}
        className="text-sm font-medium text-muted-foreground"
      >
        {label}
      </label>
      <Select
        value={value}
        onValueChange={on_change}
      >
        <SelectTrigger
          id={id}
          className="w-full min-w-0 sm:w-56"
        >
          <SelectValue placeholder={all_label} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{all_label}</SelectItem>
          {options.map((option) => (
            <SelectItem
              key={option}
              value={option}
            >
              <bdi>{format_option ? format_option(option) : option}</bdi>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
