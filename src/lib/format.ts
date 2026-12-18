/** Formats a price the way the web app does: "$" followed by the raw number. */
export function formatPrice(value: number) {
  return `$${value}`;
}
