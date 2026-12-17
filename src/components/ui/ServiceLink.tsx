"use client";

import { selectService } from "@/lib/serviceEvents";

type ServiceLinkProps = React.ComponentPropsWithoutRef<"a"> & { service: string };

/** A link to the appointment form that also preselects the service. */
export function ServiceLink({ service, onClick, ...rest }: ServiceLinkProps) {
  return (
    <a
      href="#appointment"
      onClick={(e) => {
        selectService(service);
        onClick?.(e);
      }}
      {...rest}
    />
  );
}
