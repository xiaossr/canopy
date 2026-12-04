import { DurableObject } from "cloudflare:workers";
import { z } from "zod";

const VISITOR_COOLDOWN = 15_000;
const VISITOR_WINDOW = 600_000;
const VISITOR_PREFIX = "visitor:";

const reservationSchema = z.strictObject({
    visitorId: z.string().regex(/^[a-f0-9]{64}$/),
});
type RequestWindow = { times: number[] };

export class Quota extends DurableObject {
    async fetch(request: Request): Promise<Response> {
        const parsed = reservationSchema.safeParse(await request.json());
        if (!parsed.success)
            return Response.json({
                allowed: false,
                status: 503,
                message: "实时演示暂时不可用。",
            });

        const { visitorId } = parsed.data;
        const now = Date.now();
        const result = await this.ctx.storage.transaction(async (storage) => {
            const key = `${VISITOR_PREFIX}${visitorId}`;
            const visitor = (await storage.get<RequestWindow>(key)) ?? {
                times: [],
            };
            visitor.times = visitor.times.filter(
                (time) => time > now - VISITOR_COOLDOWN
            );
            if (visitor.times.length) {
                const retryAfter = Math.ceil(
                    (Math.max(...visitor.times) + VISITOR_COOLDOWN - now) / 1000
                );
                return {
                    allowed: false,
                    status: 429,
                    message: `请等待${retryAfter}秒，再提交下一条指令。`,
                    retryAfter,
                };
            }
            await storage.put({
                [key]: { times: [now] },
            });
            if ((await storage.getAlarm()) === null)
                await storage.setAlarm(now + VISITOR_WINDOW);
            return { allowed: true };
        });
        return Response.json(result);
    }

    async alarm(): Promise<void> {
        const entries = await this.ctx.storage.list<RequestWindow>({
            prefix: VISITOR_PREFIX,
        });
        const now = Date.now();
        const expired = [...entries]
            .filter(([, value]) =>
                value.times.every((time) => time < now - VISITOR_WINDOW)
            )
            .map(([key]) => key);
        if (expired.length) await this.ctx.storage.delete(expired);
        if (entries.size > expired.length)
            await this.ctx.storage.setAlarm(now + VISITOR_WINDOW);
    }
}
