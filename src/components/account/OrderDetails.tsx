"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, Button, ButtonLink } from "@/components/ui";
import { InvoiceButton } from "@/components/order/InvoiceButton";
import { AddressLines, Card, ItemsCard, TimelineCard } from "@/components/order/OrderCards";
import { routes } from "@/config/store";
import { en } from "@/i18n/en";
import { api, isApiError, userMessage } from "@/lib/api";
import type { OrderDetail } from "@/lib/api/order-types";
import { AccountCard } from "./AccountCard";

type State = { detail: OrderDetail } | { error: string; missing: boolean } | null;

/** One order of the customer. The PDF has no page for it: the cards of PDF 07 and the address of PDF 06 (AM-74). */
export function OrderDetails({ orderNo }: { orderNo: string }) {
  const [state, setState] = useState<State>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<OrderDetail>(`/me/orders/${encodeURIComponent(orderNo)}`);
      setState({ detail: data });
    } catch (err) {
      const missing = isApiError(err) && err.status === 404;
      setState({ missing, error: missing ? en.account.orders.notFound : userMessage(err) });
    }
  }, [orderNo]);

  useEffect(() => {
    // The state changes only after the answer has arrived.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (state && "detail" in state) {
    const { order, progress } = state.detail;
    return (
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <TimelineCard order={order} progress={progress} heading="h1" />
        <div className="flex min-w-0 flex-col gap-5">
          <ItemsCard
            order={order}
            action={
              <InvoiceButton
                order={order}
                variant="outline"
                size="sm"
                className="relative before:absolute before:inset-x-0 before:-inset-y-1.5"
              />
            }
          />
          <Card title={en.order.addressTitle}>
            <AddressLines order={order} />
          </Card>
        </div>
      </div>
    );
  }
  return (
    <AccountCard title={en.order.title(orderNo)} heading="h1">
      {state === null ? (
        <p role="status" className="text-15 text-muted">
          {en.home.loading}
        </p>
      ) : (
        <div className="flex flex-col items-start gap-3.5">
          <Alert tone="error" className="w-full">
            {state.error}
          </Alert>
          {state.missing ? (
            <ButtonLink href={routes.orders} variant="outline">
              {en.account.orders.back}
            </ButtonLink>
          ) : (
            <Button variant="outline" onClick={() => void load()}>
              {en.account.tryAgain}
            </Button>
          )}
        </div>
      )}
    </AccountCard>
  );
}
