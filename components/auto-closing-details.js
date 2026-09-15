"use client";

import { useEffect, useRef } from "react";

const closeDelayMilliseconds = 200;

export default function AutoClosingDetails({ children, className }) {
  const detailsRef = useRef(null);
  const closeTimerRef = useRef(null);

  function cancelScheduledClose() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function scheduleClose() {
    cancelScheduledClose();
    closeTimerRef.current = setTimeout(() => {
      if (detailsRef.current) {
        detailsRef.current.open = false;
      }

      closeTimerRef.current = null;
    }, closeDelayMilliseconds);
  }

  useEffect(
    () => () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  return (
    <details
      className={className}
      onMouseEnter={cancelScheduledClose}
      onMouseLeave={scheduleClose}
      ref={detailsRef}
    >
      {children}
    </details>
  );
}
