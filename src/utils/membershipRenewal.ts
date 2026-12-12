const RENEW_WINDOW_DAYS = 7;

/** Renew is offered once a membership has expired, or has a week or less left. Cancelled ones are refunded, not renewed. */
export function isRenewable(expiry?: string | null, status?: string | null): boolean {
  if (!expiry || status === "CANCELLED") return false;
  const msLeft = new Date(expiry).getTime() - Date.now();
  return msLeft <= RENEW_WINDOW_DAYS * 86_400_000;
}
