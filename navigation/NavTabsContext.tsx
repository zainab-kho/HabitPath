// @/navigation/NavTabsContext.tsx
// the tabs picked for the bottom nav (every slot after habits). keeps the nav bar and the
// settings page in step, and saves the picks on the phone
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CONFIGURABLE_SLOT_COUNT, DEFAULT_NAV_TABS, NAV_DESTINATIONS, NavTabId, SELECTABLE_TABS } from '@/constants';
import { STORAGE_KEYS } from '@/storage/keys';

interface NavTabsContextType {
  // the picked tabs, in order, after habits
  navTabs: NavTabId[];
  // replace the configurable tabs; ignored unless exactly CONFIGURABLE_SLOT_COUNT valid ids
  setNavTabs: (tabs: NavTabId[]) => void;
  resetNavTabs: () => void;
  loaded: boolean;
}

const NavTabsContext = createContext<NavTabsContextType | undefined>(undefined);

// drops unknown and repeated ids. only a full set of the right size counts
function sanitize(tabs: unknown): NavTabId[] | null {
  if (!Array.isArray(tabs)) return null;
  const seen = new Set<string>();
  const valid: NavTabId[] = [];
  for (const t of tabs) {
    if (typeof t !== 'string') continue;
    if (!SELECTABLE_TABS.includes(t as NavTabId)) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    valid.push(t as NavTabId);
  }
  return valid.length === CONFIGURABLE_SLOT_COUNT ? valid : null;
}

// a saved layout from when there were a different number of slots: keeps the picks that are
// still valid, in order, and fills each empty slot with that slot's default if it isn't picked
// already, then any other default, then any other page. so going from 3 slots to 4 keeps
// someone's 3 and adds notes, the 4th default
function fitToSlots(tabs: unknown): NavTabId[] | null {
  if (!Array.isArray(tabs)) return null;
  const kept = tabs.filter((t, i): t is NavTabId =>
    typeof t === 'string' && SELECTABLE_TABS.includes(t as NavTabId) && tabs.indexOf(t) === i,
  );
  const candidates = [...DEFAULT_NAV_TABS.slice(kept.length), ...DEFAULT_NAV_TABS, ...SELECTABLE_TABS];
  const fillers = [...new Set(candidates)].filter(id => !kept.includes(id));
  return [...kept, ...fillers].slice(0, CONFIGURABLE_SLOT_COUNT);
}

export function NavTabsProvider({ children }: { children: React.ReactNode }) {
  const [navTabs, setNavTabsState] = useState<NavTabId[]>(DEFAULT_NAV_TABS);
  const [loaded, setLoaded] = useState(false);

  // hydrate from storage on mount, falling back to the default layout
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.NAV_TABS);
        const parsed = raw ? fitToSlots(JSON.parse(raw)) : null;
        if (parsed) setNavTabsState(parsed);
      } catch {
        // keep default on any read/parse error
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const setNavTabs = useCallback((tabs: NavTabId[]) => {
    const clean = sanitize(tabs);
    if (!clean) return;
    setNavTabsState(clean);
    AsyncStorage.setItem(STORAGE_KEYS.NAV_TABS, JSON.stringify(clean)).catch(() => {});
  }, []);

  const resetNavTabs = useCallback(() => {
    setNavTabsState(DEFAULT_NAV_TABS);
    AsyncStorage.setItem(STORAGE_KEYS.NAV_TABS, JSON.stringify(DEFAULT_NAV_TABS)).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({ navTabs, setNavTabs, resetNavTabs, loaded }),
    [navTabs, setNavTabs, resetNavTabs, loaded]
  );

  return <NavTabsContext.Provider value={value}>{children}</NavTabsContext.Provider>;
}

export function useNavTabs() {
  const context = useContext(NavTabsContext);
  if (!context) {
    throw new Error('useNavTabs must be used within NavTabsProvider');
  }
  return context;
}

// convenience: resolve the ids into full destinations for rendering
export function useNavDestinations() {
  const { navTabs } = useNavTabs();
  return navTabs.map(id => NAV_DESTINATIONS[id]);
}
