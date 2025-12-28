import crypto from "crypto";
import { Chart, BirthInput } from "./schema";

export type CachedChart = {
  chart: Chart;
  birthHash: string;
  createdAt: number;
};

class BaziCache {
  private chartsByHash = new Map<string, CachedChart>();
  private chartsBySession = new Map<string, CachedChart>();

  hashBirth(input: BirthInput) {
    return crypto.createHash("sha256").update(JSON.stringify(input)).digest("hex");
  }

  getByBirthHash(hash: string) {
    return this.chartsByHash.get(hash);
  }

  getBySession(sessionId: string) {
    return this.chartsBySession.get(sessionId);
  }

  set(sessionId: string, hash: string, chart: Chart) {
    const payload: CachedChart = { chart, birthHash: hash, createdAt: Date.now() };
    this.chartsByHash.set(hash, payload);
    this.chartsBySession.set(sessionId, payload);
    return payload;
  }
}

export const baziCache = new BaziCache();
