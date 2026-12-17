import { api, isApiError } from "@/lib/api";
import type { OrderDetail, TrackedOrder } from "@/lib/api/order-types";

const key = (orderNo: string) => `am_order_${orderNo}`;

/** Keeps the key to an order's confirmation in this browser tab (AM-57). */
export function keepConfirmation(orderNo: string, token: string) {
  try {
    sessionStorage.setItem(key(orderNo), token);
  } catch {
    // Storage can be switched off; the order is placed all the same.
  }
}

/** null when the order was not placed in this tab. */
export function confirmationToken(orderNo: string): string | null {
  try {
    return sessionStorage.getItem(key(orderNo));
  } catch {
    return null;
  }
}

/** For the browser that placed the order, or the signed-in customer who owns it (AM-66). */
async function getOwn<T>(orderNo: string, page: "confirmation" | "invoice", as?: "text"): Promise<T> {
  const token = confirmationToken(orderNo);
  const load = () =>
    api.get<T>(`/orders/${encodeURIComponent(orderNo)}/${page}`, {
      as,
      headers: token ? { "X-Order-Token": token } : undefined,
    });
  const { data } = await load().catch((err: unknown) => {
    // The login has ended and the API has dropped its cookies; the token still opens the order.
    if (token && isApiError(err) && err.isUnauthorized) return load();
    throw err;
  });
  return data;
}

export const getConfirmation = (orderNo: string) => getOwn<OrderDetail>(orderNo, "confirmation");

/** The printable invoice, a whole HTML page (AM-70). */
export const getInvoice = (orderNo: string) => getOwn<string>(orderNo, "invoice", "text");

/** An order for anyone who knows its number (as typed) and phone number (AM-67). */
export async function trackOrder(orderNo: string, phone: string): Promise<TrackedOrder> {
  const { data } = await api.post<TrackedOrder>("/orders/track", { orderNo, phone });
  return data;
}
