"use client";

import dynamic from "next/dynamic";

const ConfiguratorCanvas = dynamic(
  () =>
    import("@configurator").then((mod) => ({
      default: mod.ConfiguratorCanvas,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#e8e6e1]">
        <span className="text-sm tracking-wide text-neutral-500">
          Loading 3D…
        </span>
      </div>
    ),
  },
);

/** Full-viewport shell for the furniture configurator. */
export function ConfiguratorTemplate() {
  return (
    <div className="fixed inset-0 h-dvh w-dvw overflow-hidden bg-[#e8e6e1]">
      <ConfiguratorCanvas />
    </div>
  );
}
