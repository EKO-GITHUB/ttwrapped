/** An amount of data in the unit that reads best: 98.4 GB stays in GB, 1,250 GB becomes 1.25 TB. */
export function to_storage_size(gb: number): { amount: number; unit: "GB" | "TB" } {
  return gb >= 1000 ? { amount: gb / 1000, unit: "TB" } : { amount: gb, unit: "GB" };
}
