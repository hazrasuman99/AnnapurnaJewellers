import api from "./client";
import { DEFAULT_EXPERIENCE, isExperienceMode, type ExperienceMode } from "../design/themes";

/** Live site theme (public). Falls back to the default theme on any error. */
export async function getSiteExperience(): Promise<ExperienceMode> {
  try {
    const { data } = await api.get<{ mode?: string }>("/site/experience");
    return isExperienceMode(data?.mode) ? data.mode : DEFAULT_EXPERIENCE;
  } catch {
    return DEFAULT_EXPERIENCE;
  }
}

/** Admin: publish a theme for all visitors. */
export async function setSiteExperience(mode: ExperienceMode): Promise<void> {
  await api.put("/admin/site/experience", { mode });
}
