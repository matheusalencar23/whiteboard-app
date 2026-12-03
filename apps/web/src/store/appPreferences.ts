import { create } from "zustand";
import type { Preferences } from "@sketchboard/react";
import { loadPreferences, savePreferences } from "../lib/storage";

export const useAppPreferences = create<Preferences>()(() => loadPreferences());

export function setAppPreferences(preferences: Preferences) {
  useAppPreferences.setState(preferences);
}

const unsubscribe = useAppPreferences.subscribe((preferences) => savePreferences(preferences));

import.meta.hot?.dispose(unsubscribe);
