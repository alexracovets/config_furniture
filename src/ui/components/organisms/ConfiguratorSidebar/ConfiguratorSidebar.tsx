"use client";

import { Box, Layers, Palette, Ruler, Settings2 } from "lucide-react";
import { useConfiguratorView } from "@hooks";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Switch,
} from "@ui";

const PLACEHOLDER_SECTIONS = [
  { title: "Layout", icon: Layers },
  { title: "Materials", icon: Palette },
  { title: "Base / Legs", icon: Box },
] as const;

/** Config panel shell — no business logic yet. */
export function ConfiguratorSidebar() {
  const { showDimensions, setShowDimensions } = useConfiguratorView();

  return (
    <Sidebar side="left" collapsible="offcanvas" variant="sidebar">
      <SidebarHeader className="gap-1 border-b border-sidebar-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Settings2 className="size-4 text-sidebar-foreground" />
          <span className="text-sm font-semibold tracking-tight">
            Configuration
          </span>
        </div>
        <p className="text-xs text-sidebar-foreground/60">
          Model controls will appear here.
        </p>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Model</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <div className="flex h-8 items-center gap-2 rounded-md px-2 text-sm text-sidebar-foreground">
                  <Ruler className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">Dimensions</span>
                  <Switch
                    id="show-dimensions"
                    checked={showDimensions}
                    onCheckedChange={setShowDimensions}
                    aria-label="Show dimensions"
                  />
                </div>
              </SidebarMenuItem>

              {PLACEHOLDER_SECTIONS.map((section) => (
                <SidebarMenuItem key={section.title}>
                  <SidebarMenuButton tooltip={section.title}>
                    <section.icon />
                    <span>{section.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-4 py-3">
        <p className="text-[11px] text-sidebar-foreground/45">
          poo poo poo
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
