"use client";

import { useState } from "react";
import { Box, Layers, Palette, Ruler, Settings2 } from "lucide-react";
import type { WidthPatternName } from "@brain";
import { useConfiguratorModel, useConfiguratorView } from "@hooks";
import {
  Label,
  RadioGroup,
  RadioGroupItem,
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
  SidebarSeparator,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@ui";

type StepValue = "layout" | "materials" | "base";

const STEPS: Array<{ value: StepValue; title: string; icon: typeof Layers }> = [
  { value: "layout", title: "Layout", icon: Layers },
  { value: "materials", title: "Materials", icon: Palette },
  { value: "base", title: "Base / Legs", icon: Box },
];

/** UPDATED.STAND.pdf §5 — human-readable labels for the approved width patterns. */
const PATTERN_LABELS: Record<WidthPatternName, string> = {
  "equal-split": "Equal split",
  "half-split": "Half + half",
  "equal-thirds": "Equal thirds",
  "equal-quarters": "Equal quarters",
  "equal-outer-free-middle": "Equal outer, free middle",
  "half-plus-two-quarters": "Half + two quarters",
  "two-quarters-plus-half": "Two quarters + half",
  "half-locked-nested": "Half locked, nested other half",
};

/** Config panel shell — no business logic yet. */
export function ConfiguratorSidebar() {
  const { showDimensions, setShowDimensions } = useConfiguratorView();
  const {
    model,
    availablePatterns,
    selectedPatternId,
    setSelectedPatternId,
    violations,
  } = useConfiguratorModel();
  // "" = no step panel open. A real tab, not an accordion: switching steps
  // replaces the panel instead of stacking open sections.
  const [activeStep, setActiveStep] = useState<StepValue | "">("");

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

      <Tabs
        value={activeStep}
        onValueChange={(v) => setActiveStep(v as StepValue)}
        orientation="vertical"
        className="contents"
      >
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

                <TabsList className="contents">
                  {STEPS.map((step) => (
                    <SidebarMenuItem key={step.value}>
                      <TabsTrigger value={step.value} asChild>
                        <SidebarMenuButton tooltip={step.title}>
                          <step.icon />
                          <span>{step.title}</span>
                        </SidebarMenuButton>
                      </TabsTrigger>
                    </SidebarMenuItem>
                  ))}
                </TabsList>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <TabsContent value="layout">
            <SidebarSeparator className="mx-0" />
            <SidebarGroup>
              <SidebarGroupLabel>Layout patterns</SidebarGroupLabel>
              <SidebarGroupContent>
                <div className="space-y-2 px-2 py-1">
                  {model && availablePatterns.length > 0 ? (
                    <RadioGroup
                      value={selectedPatternId ?? model.layout.pattern}
                      onValueChange={(value) =>
                        setSelectedPatternId(value as WidthPatternName)
                      }
                      className="gap-2"
                    >
                      {availablePatterns.map((pattern) => (
                        <div key={pattern} className="flex items-center gap-2">
                          <RadioGroupItem
                            value={pattern}
                            id={`pattern-${pattern}`}
                          />
                          <Label
                            htmlFor={`pattern-${pattern}`}
                            className="text-xs font-normal text-sidebar-foreground"
                          >
                            {PATTERN_LABELS[pattern]}
                          </Label>
                        </div>
                      ))}
                    </RadioGroup>
                  ) : (
                    <p className="text-xs text-sidebar-foreground/50">
                      No approved patterns for this section count.
                    </p>
                  )}

                  {violations.length > 0 && (
                    <p className="text-xs text-amber-600">
                      {violations.length === 1
                        ? "1 section is outside its allowed width."
                        : `${violations.length} sections are outside their allowed width.`}
                    </p>
                  )}
                </div>
              </SidebarGroupContent>
            </SidebarGroup>
          </TabsContent>

          <TabsContent value="materials">
            <SidebarSeparator className="mx-0" />
            <SidebarGroup>
              <SidebarGroupLabel>Materials</SidebarGroupLabel>
              <SidebarGroupContent>
                <p className="px-2 py-1 text-xs text-sidebar-foreground/50">
                  Color set picker coming soon.
                </p>
              </SidebarGroupContent>
            </SidebarGroup>
          </TabsContent>

          <TabsContent value="base">
            <SidebarSeparator className="mx-0" />
            <SidebarGroup>
              <SidebarGroupLabel>Base / Legs</SidebarGroupLabel>
              <SidebarGroupContent>
                <p className="px-2 py-1 text-xs text-sidebar-foreground/50">
                  Base and leg options coming soon.
                </p>
              </SidebarGroupContent>
            </SidebarGroup>
          </TabsContent>
        </SidebarContent>
      </Tabs>

      <SidebarFooter className="border-t border-sidebar-border px-4 py-3">
        <p className="text-[11px] text-sidebar-foreground/45">poo poo poo</p>
      </SidebarFooter>
    </Sidebar>
  );
}
