"use client";

import { Box, Layers, Palette, Ruler, Settings2 } from "lucide-react";
import { useConfiguratorView } from "@hooks";
import {
  Label,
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
  { title: "Dimensions", icon: Ruler, hint: "Width, height, depth" },
  { title: "Layout", icon: Layers, hint: "Sections & modules" },
  { title: "Materials", icon: Palette, hint: "Color sets" },
  { title: "Base / Legs", icon: Box, hint: "Frame & feet" },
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

        <SidebarGroup>
          <SidebarGroupLabel>View</SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="flex items-center justify-between px-2 py-1.5">
              <Label
                htmlFor="show-dimensions"
                className="text-sm font-normal text-sidebar-foreground"
              >
                Show dimensions
              </Label>
              <Switch
                id="show-dimensions"
                checked={showDimensions}
                onCheckedChange={setShowDimensions}
              />
            </div>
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
