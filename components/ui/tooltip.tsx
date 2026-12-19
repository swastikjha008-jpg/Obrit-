"use client";

import { Tooltip as Primitive } from "radix-ui";
import type { ReactElement } from "react";

// Adapted from https://21st.dev/@originui/components/tooltip
export const TooltipProvider = Primitive.Provider;

export function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content className="orbit-tooltip" sideOffset={7}>
          {label}
          <Primitive.Arrow className="fill-[var(--elevated)]" />
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
