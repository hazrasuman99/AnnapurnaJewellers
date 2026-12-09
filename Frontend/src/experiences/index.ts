import type { ExperienceMode } from "../design/themes";
import type { Experience } from "./types";
import baisakh from "./baisakh";
import pujo from "./pujo";
import dussehra from "./dussehra";
import dhanteras from "./dhanteras";
import diwali from "./diwali";
import akshaya from "./akshaya";
import newyear from "./newyear";

/** Festivals with a full home-page experience. Others fall back to colours only. */
const EXPERIENCES: Partial<Record<ExperienceMode, Experience>> = {
  baisakh, akshaya, pujo, dussehra, dhanteras, diwali, newyear,
  // older combined theme: show Diwali
  festive: { ...diwali, mode: "festive" },
};

export function getExperience(mode: ExperienceMode): Experience | null {
  return EXPERIENCES[mode] ?? null;
}

export type { Experience } from "./types";
