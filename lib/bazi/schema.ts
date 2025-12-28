import { z } from "zod";

export const pillarSchema = z.object({
  stem: z.string(),
  branch: z.string(),
  ganzhi: z.string()
});

export const birthInfoSchema = z.object({
  calendar: z.enum(["solar", "lunar"]),
  date: z.string(),
  time: z.string().nullable(),
  time_unknown: z.boolean().default(false),
  location: z.string().default(""),
  timezone: z.string(),
  options: z.object({
    dst: z.boolean().default(false),
    trueSolar: z.boolean().default(false),
    ziHourSplit: z.boolean().default(false)
  })
});

export const luckCycleSchema = z.object({
  start_age: z.number(),
  start_date: z.string(),
  ganzhi: z.string(),
  years: z.object({ from: z.number(), to: z.number() })
});

export const annualFortuneSchema = z.object({
  year: z.number(),
  ganzhi: z.string(),
  notes: z.string().optional()
});

export const chartSchema = z.object({
  birth: birthInfoSchema,
  pillars: z.object({
    year: pillarSchema,
    month: pillarSchema,
    day: pillarSchema,
    hour: pillarSchema
  }),
  day_master: z.string(),
  ten_gods: z.record(z.string()),
  elements: z.object({
    method: z.string(),
    counts: z.record(z.number())
  }),
  strength: z.object({
    label: z.string(),
    score: z.number()
  }),
  luck_cycles: z.array(luckCycleSchema),
  annual_fortune: z.array(annualFortuneSchema),
  warnings: z.object({
    ok: z.boolean(),
    issues: z.array(z.string())
  })
});

export const birthInputSchema = birthInfoSchema.extend({
  name: z.string().optional()
});

export type BirthInput = z.infer<typeof birthInputSchema>;
export type Chart = z.infer<typeof chartSchema>;
