import { useEffect, useRef } from "react";

const ACTIVITY_EVENTS = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"] as const;

/**
 * Auto-logout after a period of inactivity (audit finding 2 / HIPAA automatic logoff).
 * Calls the same logout() used by the Sign Out button, so storage and the query
 * cache are cleared and the server session is revoked in one place.
 */
export function useIdleLogout(enabled: boolean, onIdle: () => void, minutes: number) {
  const onIdleRef = useRef(onIdle);
  onIdleRef.current = onIdle;

  useEffect(() => {
    if (!enabled || !(minutes > 0)) return;
    const limit = minutes * 60 * 1000;
    let timer: ReturnType<typeof setTimeout>;

    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => onIdleRef.current(), limit);
    };

    arm();
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, arm, { passive: true }));
    return () => {
      clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, arm));
    };
  }, [enabled, minutes]);
}
