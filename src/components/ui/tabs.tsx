"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Tabs following the WAI-ARIA APG tabs pattern with the shadcn/Radix API (`value`, `onValueChange`, `TabsList`,
 * `TabsTrigger`, `TabsContent`), built by hand because `@radix-ui/react-tabs` is not a dependency. The tablist is one
 * tab stop; Left/Right move with wrap-around, Home/End jump to the ends, and focus selects the tab (automatic
 * activation). Only the active panel renders its children.
 */
type Tabs_Context_Value = {
  base_id: string;
  value: string;
  on_value_change: (value: string) => void;
};

const Tabs_Context = React.createContext<Tabs_Context_Value | null>(null);

function Tabs({
  value,
  onValueChange,
  className,
  ...props
}: React.ComponentProps<"div"> & { value: string; onValueChange: (value: string) => void }) {
  const base_id = React.useId();

  return (
    <Tabs_Context.Provider value={{ base_id, value, on_value_change: onValueChange }}>
      <div
        data-slot="tabs"
        className={cn("flex flex-col gap-2", className)}
        {...props}
      />
    </Tabs_Context.Provider>
  );
}

function TabsList({ className, onKeyDown, ...props }: React.ComponentProps<"div">) {
  const { on_value_change } = useTabs_Context("TabsList");

  const handle_key_down = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;

    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
    const index = tabs.findIndex((tab) => tab === event.target);
    if (index === -1) return;

    const next_tab = get_next_tab(tabs, index, event.key);
    if (!next_tab) return;

    event.preventDefault();
    next_tab.focus();
    const next_value = next_tab.dataset.value;
    if (next_value !== undefined) on_value_change(next_value);
  };

  return (
    <div
      role="tablist"
      data-slot="tabs-list"
      onKeyDown={handle_key_down}
      className={cn(
        "inline-flex w-fit items-center justify-center gap-1 rounded-lg bg-muted p-1 text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function TabsTrigger({ value, className, onClick, ...props }: React.ComponentProps<"button"> & { value: string }) {
  const context = useTabs_Context("TabsTrigger");
  const is_selected = context.value === value;

  const handle_click = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) context.on_value_change(value);
  };

  return (
    <button
      type="button"
      role="tab"
      id={get_trigger_id(context.base_id, value)}
      aria-selected={is_selected}
      aria-controls={get_content_id(context.base_id, value)}
      tabIndex={is_selected ? 0 : -1}
      data-state={is_selected ? "active" : "inactive"}
      data-value={value}
      data-slot="tabs-trigger"
      onClick={handle_click}
      className={cn(
        "inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-transparent px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-hidden transition-[color,background-color,border-color,box-shadow] duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-input data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm pointer-coarse:min-h-11 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ value, className, children, ...props }: React.ComponentProps<"div"> & { value: string }) {
  const context = useTabs_Context("TabsContent");
  const is_selected = context.value === value;

  return (
    <div
      role="tabpanel"
      id={get_content_id(context.base_id, value)}
      aria-labelledby={get_trigger_id(context.base_id, value)}
      hidden={!is_selected}
      tabIndex={0}
      data-state={is_selected ? "active" : "inactive"}
      data-slot="tabs-content"
      className={cn(
        "min-w-0 flex-1 outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
        className,
      )}
      {...props}
    >
      {is_selected ? children : null}
    </div>
  );
}

function useTabs_Context(component_name: string) {
  const context = React.useContext(Tabs_Context);
  if (!context) throw new Error(`${component_name} must be used within <Tabs>`);
  return context;
}

function get_next_tab(tabs: HTMLButtonElement[], index: number, key: string) {
  if (key === "ArrowRight") return tabs[(index + 1) % tabs.length];
  if (key === "ArrowLeft") return tabs[(index - 1 + tabs.length) % tabs.length];
  if (key === "Home") return tabs[0];
  if (key === "End") return tabs.at(-1);
  return undefined;
}

function get_trigger_id(base_id: string, value: string) {
  return `${base_id}-trigger-${value}`;
}

function get_content_id(base_id: string, value: string) {
  return `${base_id}-content-${value}`;
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
