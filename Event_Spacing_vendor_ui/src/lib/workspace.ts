"use client";

import { useEffect, useState } from "react";

const STORAGE_ID_KEY = "es_active_workspace_id";
const STORAGE_NAME_KEY = "es_active_workspace_name";
export const WORKSPACE_EVENT = "es_workspace_changed";

export interface ActiveWorkspace {
  venueId: string; // "all" or specific MongoDB venue id
  venueName: string;
}

export function getStoredWorkspace(): ActiveWorkspace {
  if (typeof window === "undefined") {
    return { venueId: "all", venueName: "All Venues" };
  }
  return {
    venueId: localStorage.getItem(STORAGE_ID_KEY) || "all",
    venueName: localStorage.getItem(STORAGE_NAME_KEY) || "All Venues",
  };
}

export function setActiveWorkspace(venueId: string, venueName: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_ID_KEY, venueId);
  localStorage.setItem(STORAGE_NAME_KEY, venueName);
  window.dispatchEvent(
    new CustomEvent(WORKSPACE_EVENT, { detail: { venueId, venueName } })
  );
}

export function useActiveWorkspace(): ActiveWorkspace {
  const [ws, setWs] = useState<ActiveWorkspace>({
    venueId: "all",
    venueName: "All Venues",
  });

  useEffect(() => {
    setWs(getStoredWorkspace());
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<ActiveWorkspace>).detail;
      if (detail) {
        setWs(detail);
      } else {
        setWs(getStoredWorkspace());
      }
    };
    window.addEventListener(WORKSPACE_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(WORKSPACE_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  return ws;
}
