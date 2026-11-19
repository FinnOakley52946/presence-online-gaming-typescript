import { z } from "zod";

const base_url = "https://api.infrai.cc/v1";
const envelopeSchema = z.object({
  ok: z.boolean(),
  data: z.unknown().optional(),
  error: z.object({ code: z.string(), message: z.string().optional() }).optional(),
  metadata: z.record(z.unknown()).optional()
});

export type PresenceRow = { identity: string; display_name?: string };
export type PresenceResponse = { users?: PresenceRow[]; participants?: PresenceRow[] };

export class InfraiRequestError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number, message: string) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export class InfraiPresenceClient {
  private key: string;
  constructor(key: string) { this.key = key; }

  private async request(path: string, method: "GET" | "POST", body?: unknown, retryKey?: string): Promise<unknown> {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await fetch(`${base_url}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.key}`,
          "Content-Type": "application/json",
          ...(retryKey ? { "Idempotency-Key": retryKey } : {})
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      });
      const raw: unknown = await response.json();
      const envelope = envelopeSchema.parse(raw);
      if (!envelope.ok) {
        const error = envelope.error ?? { code: "REQUEST_REJECTED", message: "Request rejected" };
        throw new InfraiRequestError(error.code, response.status, error.message ?? error.code);
      }
      if (response.status === 429 && attempt < 3) {
        const retryAfter = Number(response.headers.get("retry-after") ?? "0");
        const delay = retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      if (!response.ok) throw new Error(`Infrai transport status ${response.status}`);
      return envelope.data;
    }
    throw new Error("Infrai request retry budget exhausted");
  }

  async createChannel(channel: string): Promise<unknown> {
    return this.request("/realtime/channel/create", "POST", { channel, type: "presence", vendor: "tencent_im" }, `channel:${channel}`);
  }

  async getPresence(channel: string): Promise<PresenceResponse> {
    return this.request(`/realtime/presence/get/${encodeURIComponent(channel)}`, "GET") as Promise<PresenceResponse>;
  }

  async publish(channel: string, event: string, data: unknown, account_id: string, requestId: string): Promise<unknown> {
    return this.request("/realtime/publish", "POST", { channel, event, data, account_id }, requestId);
  }
}
