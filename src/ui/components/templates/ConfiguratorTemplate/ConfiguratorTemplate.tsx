"use client";

import dynamic from "next/dynamic";
import type { CSSProperties } from "react";
import { ConfiguratorSidebar } from "@organisms";
import { ConfiguratorModelProvider, ConfiguratorViewProvider } from "@hooks";
import { SidebarProvider, SidebarTrigger } from "@ui";
import { useSidebarOverlayLeftPx } from "./useSidebarOverlayLeftPx";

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

function ConfiguratorShell() {
  const overlayLeftPx = useSidebarOverlayLeftPx();

  return (
    <>
      <div
        data-testid="configurator-canvas-root"
        className="pointer-events-auto fixed inset-0 z-0"
      >
        <ConfiguratorCanvas />
      </div>

      <div
        data-testid="configurator-sidebar-root"
        className="pointer-events-auto relative z-10"
      >
        <ConfiguratorSidebar />
      </div>

      <div
        data-testid="configurator-sidebar-trigger-wrap"
        className="pointer-events-auto fixed top-3 z-20"
        style={{ left: overlayLeftPx + 12 }}
      >
        <SidebarTrigger
          data-testid="configurator-sidebar-trigger"
          className="rounded-md border border-black/10 bg-white/90 shadow-sm backdrop-blur"
        />
      </div>
    </>
  );
}

/** Full-viewport shell: overlay sidebar (left) + camera-aware 3D scene. */
export function ConfiguratorTemplate() {
  return (
    <div
      className="fixed inset-0 h-dvh w-dvw overflow-hidden bg-[#e8e6e1]"
      style={
        {
          "--sidebar-width": "20rem",
        } as CSSProperties
      }
    >
      <ConfiguratorModelProvider>
        <ConfiguratorViewProvider>
          <SidebarProvider defaultOpen className="contents">
            <ConfiguratorShell />
          </SidebarProvider>
        </ConfiguratorViewProvider>
      </ConfiguratorModelProvider>
    </div>
  );
}
