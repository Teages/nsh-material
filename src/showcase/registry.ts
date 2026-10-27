/**
 * Showcase registry — the gallery's categories in display order.
 *
 * The shell renders every entry twice: as a home card (title, icon,
 * description) and as a rail/bar destination (id, icon, title). Adding a
 * page = one import + one entry here.
 */

import type { Component } from "nsh";
import type { IconName } from "../md3/icon";

import { ButtonsPage } from "./pages/buttons";
import { SelectionPage } from "./pages/selection";
import { ContainersPage } from "./pages/containers";
import { InputsPage } from "./pages/inputs";
import { NavigationPage } from "./pages/navigation";
import { ListsPage } from "./pages/lists";
import { OverlaysPage } from "./pages/overlays";
import { ThemePage } from "./pages/theme";
import { MotionPage } from "./pages/motion";

/** One gallery category: a destination and the page it opens. */
export type Category = {
  id: string;
  title: string;
  icon: IconName;
  description: string;
  Page: Component;
};

export const CATEGORIES: Category[] = [
  {
    id: "buttons",
    title: "Buttons",
    icon: "edit",
    description: "Common buttons, icon buttons, FABs and segmented buttons in every variant.",
    Page: ButtonsPage,
  },
  {
    id: "selection",
    title: "Selection",
    icon: "check-circle",
    description: "Checkboxes, radio buttons, switches and sliders for picking values.",
    Page: SelectionPage,
  },
  {
    id: "containers",
    title: "Containers",
    icon: "image",
    description: "Cards, chips, progress indicators, badges and dividers that group content.",
    Page: ContainersPage,
  },
  {
    id: "inputs",
    title: "Inputs",
    icon: "person",
    description: "Text fields and search bars for entering and finding text.",
    Page: InputsPage,
  },
  {
    id: "navigation",
    title: "Navigation",
    icon: "home",
    description: "App bars, navigation bar and rail, and tabs for moving between screens.",
    Page: NavigationPage,
  },
  {
    id: "lists",
    title: "Lists",
    icon: "menu",
    description: "List items that group related rows of content and actions.",
    Page: ListsPage,
  },
  {
    id: "overlays",
    title: "Overlays",
    icon: "info",
    description: "Dialogs, bottom sheets, snackbars, menus and tooltips floating above the UI.",
    Page: OverlaysPage,
  },
  {
    id: "theme",
    title: "Theme",
    icon: "palette",
    description: "Color roles, the shape scale and the type scale that style everything.",
    Page: ThemePage,
  },
  {
    id: "motion",
    title: "Motion",
    icon: "animation",
    description: "Springs, easings and durations that give the system its feel.",
    Page: MotionPage,
  },
];
