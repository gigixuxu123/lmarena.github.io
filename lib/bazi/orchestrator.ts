import fs from "fs";
import path from "path";
import crypto from "crypto";
import { callDeepseek } from "../providers/deepseek";
import { callGemini } from "../providers/gemini";
import { baziCache } from "./cache";
import { chartSchema, birthInputSchema, BirthInput, Chart } from "./schema";

const deepseekSystem = fs.readFileSync(path.join(process.cwd(), "prompts/deepseek_chart.system.txt"), "utf8");
const deepseekUserTemplate = fs.readFileSync(path.join(process.cwd(), "prompts/deepseek_chart.user.txt"), "utf8");
const geminiSystem = fs.readFileSync(path.join(process.cwd(), "prompts/gemini_chat.system.txt"), "utf8");
const geminiUserTemplate = fs.readFileSync(path.join(process.cwd(), "prompts/gemini_chat.user.txt"), "utf8");

function buildUserPrompt(template: string, replacements: Record<string, string>) {
  return Object.entries(replacements).reduce(
    (text, [key, value]) => text.replaceAll(key, value),
    template
  );
}

function extractJson(text: string) {
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace >= 0 && lastBrace > firstBrace) {
    try {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1));
    } catch (err) {
      // fallthrough
    }
  }
  return null;
}

function buildSummary(chart: Chart) {
  const { pillars, day_master, strength } = chart;
  return `日主 ${day_master}，四柱：${pillars.year.ganzhi}年 ${pillars.month.ganzhi}月 ${pillars.day.ganzhi}日 ${pillars.hour.ganzhi}时；用神/格局倾向：${strength.label} (评分 ${strength.score}).`;
}

export async function generateChart(input: unknown, sessionId?: string) {
  const parsedBirth = birthInputSchema.parse(input);
  const birthHash = baziCache.hashBirth(parsedBirth);

  const cached = baziCache.getByBirthHash(birthHash);
  const activeSessionId = sessionId || crypto.randomUUID();
  if (cached) {
    baziCache.set(activeSessionId, birthHash, cached.chart);
    return { chart: cached.chart, sessionId: activeSessionId, summary: buildSummary(cached.chart), cached: true };
  }

  const userPrompt = buildUserPrompt(deepseekUserTemplate, {
    "{{BIRTH_INPUT_JSON}}": JSON.stringify(parsedBirth)
  });

  const primary = await callDeepseek([
    { role: "system", content: deepseekSystem },
    { role: "user", content: userPrompt }
  ]);

  const { chart, errors } = await validateChart(primary, parsedBirth);

  if (chart) {
    baziCache.set(activeSessionId, birthHash, chart);
    return { chart, sessionId: activeSessionId, summary: buildSummary(chart), cached: false };
  }

  const fixPrompt = `The previous JSON had validation issues. Errors: ${errors.join(", ")}. Please fix and return ONLY corrected JSON.`;
  const retry = await callDeepseek([
    { role: "system", content: deepseekSystem },
    { role: "assistant", content: primary },
    { role: "user", content: `${userPrompt}\n${fixPrompt}` }
  ]);

  const retryResult = await validateChart(retry, parsedBirth);
  if (retryResult.chart) {
    baziCache.set(activeSessionId, birthHash, retryResult.chart);
    return { chart: retryResult.chart, sessionId: activeSessionId, summary: buildSummary(retryResult.chart), cached: false };
  }

  throw new Error("无法生成稳定的排盘，请检查出生时间/地点后重试。");
}

async function validateChart(text: string, birth: BirthInput) {
  const parsed = extractJson(text);
  if (!parsed) {
    return { chart: null as Chart | null, errors: ["未能解析JSON"] };
  }

  const mergeBirth = { ...parsed.birth, ...birth };
  parsed.birth = mergeBirth;
  const result = chartSchema.safeParse(parsed);

  if (!result.success) {
    return { chart: null as Chart | null, errors: result.error.errors.map((e) => e.message) };
  }

  if (!result.data.warnings.ok) {
    return { chart: null as Chart | null, errors: result.data.warnings.issues.length ? result.data.warnings.issues : ["warnings.ok=false"] };
  }

  return { chart: result.data, errors: [] };
}

export async function answerWithGemini(params: {
  chart: Chart;
  sessionId: string;
  message: string;
  history?: { role: "user" | "assistant"; content: string }[];
}) {
  const conversationLog = (params.history || [])
    .map((item) => `${item.role === "assistant" ? "Assistant" : "User"}: ${item.content}`)
    .join("\n");

  const userPrompt = buildUserPrompt(geminiUserTemplate, {
    "{{CHART_JSON}}": JSON.stringify(params.chart, null, 2),
    "{{CONVERSATION_LOG}}": conversationLog || "(none)",
    "{{USER_MESSAGE}}": params.message
  });

  const response = await callGemini({
    systemPrompt: geminiSystem,
    userPrompt,
    history: params.history
  });

  return response;
}
