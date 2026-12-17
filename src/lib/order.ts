/** Keeps the key to an order's confirmation in this browser tab; Phase 4 opens the details with it (AM-57). */
export function keepConfirmation(orderNo: string, token: string) {
  try {
    sessionStorage.setItem(`am_order_${orderNo}`, token);
  } catch {
    // Storage can be switched off; the order is placed all the same.
  }
}
