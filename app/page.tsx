"use client";

import { FormEvent, useState } from "react";
import type { Chart } from "@/lib/bazi/schema";

const defaultBirth = {
  calendar: "solar",
  date: "",
  time: "",
  time_unknown: false,
  location: "",
  timezone: "UTC+8",
  options: {
    dst: false,
    trueSolar: false,
    ziHourSplit: true
  }
};

export default function Home() {
  const [birth, setBirth] = useState(defaultBirth);
  const [chart, setChart] = useState<Chart | null>(null);
  const [summary, setSummary] = useState<string>("");
  const [sessionId, setSessionId] = useState<string>("");
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [loadingChart, setLoadingChart] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [error, setError] = useState<string>("");
  const [chatInput, setChatInput] = useState<string>("");

  const handleBirthChange = (key: string, value: any) => {
    setBirth((prev) => ({ ...prev, [key]: value }));
  };

  const handleOptionChange = (key: "dst" | "trueSolar" | "ziHourSplit", value: boolean) => {
    setBirth((prev) => ({ ...prev, options: { ...prev.options, [key]: value } }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoadingChart(true);
    setError("");
    setMessages([]);
    setChart(null);

    try {
      const payload = {
        birth: {
          ...birth,
          time: birth.time_unknown ? null : birth.time || null
        }
      };

      const res = await fetch("/api/chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "生成排盘失败");
      }

      setChart(data.chart);
      setSummary(data.summary);
      setSessionId(data.sessionId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingChart(false);
    }
  };

  const handleSend = async () => {
    if (!chatInput.trim() || !sessionId) return;
    const nextMessages = [...messages, { role: "user" as const, content: chatInput }];
    setMessages(nextMessages);
    setLoadingChat(true);
    setError("");
    const currentInput = chatInput;
    setChatInput("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: currentInput, history: nextMessages })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "解读失败");
      }

      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingChat(false);
    }
  };

  return (
    <main>
      <h1 style={{ marginBottom: 8 }}>AI运势 · Bazi + AI</h1>
      <p className="small" style={{ marginTop: 0, marginBottom: 24 }}>
        以八字为一扇窗，结合现代建议。娱乐/自我反思用途，不构成医疗/法律/财务建议。
      </p>

      <div className="card" style={{ marginBottom: 20 }}>
        <h2 className="section-title">填写生日</h2>
        <form onSubmit={handleSubmit} className="flex-col" style={{ gap: 12 }}>
          <div className="row">
            <div>
              <label>历法</label>
              <select value={birth.calendar} onChange={(e) => handleBirthChange("calendar", e.target.value)}>
                <option value="solar">公历 (Solar)</option>
                <option value="lunar">农历 (Lunar)</option>
              </select>
            </div>
            <div>
              <label>日期</label>
              <input
                type="date"
                required
                value={birth.date}
                onChange={(e) => handleBirthChange("date", e.target.value)}
              />
            </div>
            <div>
              <label>时间</label>
              <input
                type="time"
                disabled={birth.time_unknown}
                value={birth.time}
                onChange={(e) => handleBirthChange("time", e.target.value)}
              />
              <div className="small">
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                  <input
                    type="checkbox"
                    checked={birth.time_unknown}
                    onChange={(e) => handleBirthChange("time_unknown", e.target.checked)}
                    style={{ width: 16 }}
                  />
                  不确定时间
                </label>
              </div>
            </div>
            <div>
              <label>时区</label>
              <input
                type="text"
                placeholder="例如 UTC+8"
                value={birth.timezone}
                onChange={(e) => handleBirthChange("timezone", e.target.value)}
              />
            </div>
          </div>

          <div className="row">
            <div>
              <label>地点</label>
              <input
                type="text"
                placeholder="城市/坐标"
                value={birth.location}
                onChange={(e) => handleBirthChange("location", e.target.value)}
              />
            </div>
            <div className="flex-col" style={{ gap: 6 }}>
              <label style={{ marginBottom: 0 }}>高级选项</label>
              <label className="small" style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                <input
                  type="checkbox"
                  checked={birth.options.dst}
                  onChange={(e) => handleOptionChange("dst", e.target.checked)}
                  style={{ width: 16 }}
                />
                夏令时 (DST)
              </label>
              <label className="small" style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                <input
                  type="checkbox"
                  checked={birth.options.trueSolar}
                  onChange={(e) => handleOptionChange("trueSolar", e.target.checked)}
                  style={{ width: 16 }}
                />
                真太阳时校正
              </label>
              <label className="small" style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                <input
                  type="checkbox"
                  checked={birth.options.ziHourSplit}
                  onChange={(e) => handleOptionChange("ziHourSplit", e.target.checked)}
                  style={{ width: 16 }}
                />
                子时分割 (23:00-01:00)
              </label>
            </div>
          </div>

          <div className="flex" style={{ alignItems: "center", gap: 12 }}>
            <button type="submit" className="primary" disabled={loadingChart}>
              {loadingChart ? "生成中..." : "生成排盘"}
            </button>
            {summary && <span className="summary">{summary}</span>}
          </div>
        </form>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}

      {chart && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 className="section-title">排盘概要</h2>
          <div className="small" style={{ marginBottom: 8 }}>
            仅供娱乐/自我反思，不构成专业建议。请理性参考。
          </div>
          <pre style={{ whiteSpace: "pre-wrap", background: "#f3f4f6", padding: 12, borderRadius: 10 }}>
            {JSON.stringify(chart, null, 2)}
          </pre>
        </div>
      )}

      <div className="card">
        <h2 className="section-title">AI解读 / 提问</h2>
        <div className="small" style={{ marginBottom: 10 }}>
          生成排盘后再提问。Gemini仅基于排盘JSON，不会重新计算八字。
        </div>
        <div className="chat-box">
          {messages.length === 0 && <div className="small">暂无对话</div>}
          {messages.map((m, idx) => (
            <div key={idx} className={`chat-message ${m.role}`}>
              <strong>{m.role === "assistant" ? "AI" : "你"}：</strong> {m.content}
            </div>
          ))}
        </div>
        <div className="flex" style={{ marginTop: 12 }}>
          <textarea
            placeholder={chart ? "输入你的问题，例如：今年事业如何？" : "请先生成排盘"}
            value={chatInput}
            disabled={!chart || loadingChat}
            onChange={(e) => setChatInput(e.target.value)}
            rows={3}
          />
          <button className="primary" onClick={handleSend} disabled={!chart || loadingChat}>
            {loadingChat ? "思考中..." : "发送"}
          </button>
        </div>
        <div className="small" style={{ marginTop: 8 }}>
          拒绝宿命论，避免医疗/法律/财务决策；如有需要请咨询专业人士。
        </div>
      </div>
    </main>
  );
}
