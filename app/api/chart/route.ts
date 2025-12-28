import { NextResponse } from "next/server";
import { generateChart } from "@/lib/bazi/orchestrator";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const sessionId = body?.sessionId as string | undefined;
    const result = await generateChart(body?.birth || body, sessionId);
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: (error as Error).message || "无法生成排盘" },
      { status: 400 }
    );
  }
}
