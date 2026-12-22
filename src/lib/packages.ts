/** "₦15,000" */
export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}
