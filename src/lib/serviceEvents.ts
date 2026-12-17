/**
 * Lets a "View Details" button anywhere on the page preselect a service in the appointment form.
 * A DOM event keeps the sections independent: no shared React context is needed.
 */
export const SELECT_SERVICE_EVENT = "jac:select-service";

export function selectService(slug: string) {
  window.dispatchEvent(new CustomEvent<string>(SELECT_SERVICE_EVENT, { detail: slug }));
}
