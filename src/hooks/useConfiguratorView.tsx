"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ConfiguratorViewState = {
  showDimensions: boolean;
  setShowDimensions: (value: boolean) => void;
};

const ConfiguratorViewContext = createContext<ConfiguratorViewState | null>(
  null,
);

/** View-only UI state shared between the sidebar and the 3D scene. */
export function ConfiguratorViewProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [showDimensions, setShowDimensions] = useState(false);

  const value = useMemo(
    () => ({ showDimensions, setShowDimensions }),
    [showDimensions],
  );

  return (
    <ConfiguratorViewContext.Provider value={value}>
      {children}
    </ConfiguratorViewContext.Provider>
  );
}

export function useConfiguratorView(): ConfiguratorViewState {
  const ctx = useContext(ConfiguratorViewContext);
  if (!ctx) {
    throw new Error(
      "useConfiguratorView must be used within ConfiguratorViewProvider",
    );
  }
  return ctx;
}
