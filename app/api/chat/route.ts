import { NextResponse } from "next/server";
import { answerWithGemini } from "@/lib/bazi/orchestrator";
import { baziCache } from "@/lib/bazi/cache";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const sessionId = body?.sessionId as string | undefined;
    const message = body?.message as string | undefined;
    const history = (body?.history || []) as { role: "user" | "assistant"; content: string }[];

    if (!sessionId) {
      return NextResponse.json({ error: "缺少 sessionId" }, { status: 400 });
    }
    if (!message) {
      return NextResponse.json({ error: "缺少 message" }, { status: 400 });
    }

    const cached = baziCache.getBySession(sessionId);
    if (!cached) {
      return NextResponse.json({ error: "未找到对应排盘，请重新生成" }, { status: 404 });
    }

    const reply = await answerWithGemini({
      chart: cached.chart,
      sessionId,
      message,
      history
    });

    return NextResponse.json({ reply });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: (error as Error).message || "无法生成回答" },
      { status: 400 }
    );
  }
}
