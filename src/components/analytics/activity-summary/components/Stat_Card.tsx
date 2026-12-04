import React from "react";

interface Stat_Card_Props {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: "blue" | "green" | "purple" | "pink" | "orange" | "indigo" | "teal" | "cyan" | "red";
}

export default function Stat_Card({ icon, label, value, color }: Stat_Card_Props) {
  const colorStyles = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
    pink: "bg-pink-50 text-pink-600",
    orange: "bg-orange-50 text-orange-600",
    indigo: "bg-indigo-50 text-indigo-600",
    teal: "bg-teal-50 text-teal-600",
    cyan: "bg-cyan-50 text-cyan-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="flex items-center gap-4 rounded-xl border border-border p-4">
      <div className={`rounded-lg p-3 ${colorStyles[color]}`}>{icon}</div>
      <div>
        <div className="text-2xl font-bold text-foreground">{value}</div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}
