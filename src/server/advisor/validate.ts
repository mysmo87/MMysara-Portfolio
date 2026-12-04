import { z } from "zod";
import { TAB_IDS } from "@/content/domain-experience";
import { domains } from "@/content/domains";

export const MAX_MESSAGE_CHARS = 1000;
export const MAX_HISTORY = 12;
export const MAX_BODY_BYTES = 32_000;

// Control characters other than tab and newline are stripped.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();

const message = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().transform(clean).pipe(z.string().min(1).max(4000)),
});

export const advisorRequestSchema = z
  .object({
    messages: z.array(message).min(1).max(MAX_HISTORY),
    solution: z
      .string()
      .regex(/^[a-z0-9-]{1,80}$/)
      .optional(),
    // Page context: ids only; titles are never taken from the browser.
    domain: z.enum(domains.map((d) => d.id) as [string, ...string[]]).optional(),
    tab: z.enum(TAB_IDS).optional(),
  })
  .superRefine((value, ctx) => {
    const msgs = value.messages;
    if (msgs[0]?.role !== "user") {
      ctx.addIssue({ code: "custom", message: "Conversation must start with a visitor message." });
    }
    const last = msgs[msgs.length - 1];
    if (last?.role !== "user") {
      ctx.addIssue({ code: "custom", message: "The last message must come from the visitor." });
    } else if (last.content.length > MAX_MESSAGE_CHARS) {
      ctx.addIssue({ code: "custom", message: `Messages are limited to ${MAX_MESSAGE_CHARS} characters.` });
    }
    for (let i = 1; i < msgs.length; i++) {
      if (msgs[i].role === msgs[i - 1].role) {
        ctx.addIssue({ code: "custom", message: "Messages must alternate between visitor and advisor." });
        break;
      }
    }
  });

export type AdvisorRequest = z.infer<typeof advisorRequestSchema>;
