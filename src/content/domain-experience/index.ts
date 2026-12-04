import type { DomainId } from "../types";
import { borders } from "./borders";
import { crisis } from "./crisis";
import { integrity } from "./integrity";
import { justice } from "./justice";
import { policing } from "./policing";
import { traffic } from "./traffic";
import type { DomainExperience } from "./types";

export type * from "./types";

/** Domain experience content, in the same order as `domains`. */
export const domainExperiences: DomainExperience[] = [policing, traffic, borders, justice, integrity, crisis];

export const experienceFor = (id: DomainId): DomainExperience | undefined => domainExperiences.find((d) => d.id === id);

export const TAB_IDS = ["challenges", "solutions", "architecture", "global-practice", "outlook"] as const;
export type DomainTab = (typeof TAB_IDS)[number];
