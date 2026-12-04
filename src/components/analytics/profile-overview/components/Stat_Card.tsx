type Stat_Card_Props = {
  icon: React.ReactNode;
  label: string;
  value: string | number;
};

export default function Stat_Card({ icon, label, value }: Stat_Card_Props) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-border bg-muted/50 p-4">
      <div className="mb-2 text-muted-foreground">{icon}</div>
      <div className="text-2xl font-bold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
