type Setting_Item_Props = {
  label: string;
  value: string;
  icon?: React.ReactNode;
};

export default function Setting_Item({ label, value, icon }: Setting_Item_Props) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        {icon && <div className="mt-0.5 text-muted-foreground">{icon}</div>}
        <div>
          <div className="text-sm font-medium text-foreground">{label}</div>
        </div>
      </div>
      <div className="text-sm font-semibold text-foreground/80">{value}</div>
    </div>
  );
}
