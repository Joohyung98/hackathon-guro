"use client";

import { createLocalStore } from "./local-store";
import type { Place, Visit, VisitPlace } from "./types";

/** 방문 기록 (localStorage "my-visits") */
export const visitsStore = createLocalStore<Visit>("my-visits");

function toVisitPlace(p: Place | VisitPlace): VisitPlace {
  const { id, name, mainCategory, category, address, lat, lng, url } = p;
  return { id, name, mainCategory, category, address, lat, lng, url };
}

export function addVisit(place: Place | VisitPlace, date: string) {
  const visit: Visit = {
    id: crypto.randomUUID(),
    date,
    place: toVisitPlace(place),
    createdAt: new Date().toISOString(),
  };
  visitsStore.update((list) => [...list, visit]);
  return visit;
}

export function removeVisit(id: string) {
  visitsStore.update((list) => list.filter((v) => v.id !== id));
}
