import { useEffect } from "react";

/** Sets the browser tab title for pages that render in the browser. */
export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Support Ticket System`;
  }, [title]);
}
