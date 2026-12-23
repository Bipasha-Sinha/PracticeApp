/** Formats a price the way the web app does: "$" followed by the raw number. */
export function formatPrice(value: number) {
  return `$${value}`;
}

/** Formats a calculated amount, such as a line total, with two decimals as the web cart does. */
export function formatAmount(value: number) {
  return `$${value.toFixed(2)}`;
}
