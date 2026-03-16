"use client";

import { useEffect } from "react";

export default function AccountWelcomeBeacon() {
  useEffect(() => {
    void fetch("/api/account/welcome", {
      method: "POST",
      credentials: "same-origin",
      keepalive: true,
    }).catch(() => {});
  }, []);

  return null;
}
