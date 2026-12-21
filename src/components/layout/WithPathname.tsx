"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

type Render = (pathname: string) => ReactNode;

/**
 * The address for parts of the layout. While Next.js renders a product or category again on the live server
 * (after a change in the admin panel, or a new product), the address is not known: without this boundary the
 * whole page answers with an error. Until it is known, `pathname` is "". `next dev` does not show the problem.
 */
export function WithPathname({ children }: { children: Render }) {
  return (
    <Suspense fallback={children("")}>
      <Reader>{children}</Reader>
    </Suspense>
  );
}

function Reader({ children }: { children: Render }) {
  return children(usePathname());
}
