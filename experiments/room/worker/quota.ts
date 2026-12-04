import { DurableObject } from "cloudflare:workers";
import { z } from "zod";

const DAILY_TOKEN_LIMIT = 150_000;
const GLOBAL_COOLDOWN = 65_000;
const VISITOR_COOLDOWN = 30_000;
const VISITOR_WINDOW = 600_000;
const VISITOR_REQUEST_LIMIT = 6;
const VISITOR_PREFIX = "visitor:";

const reservationSchema = z.strictObject({
    visitorId: z.string().regex(/^[a-f0-9]{64}$/),
    dailyRequestLimit: z.number().int().min(1).max(40),
    reservedTokens: z.number().int().positive(),
});
type DailyUsage = { day: string; count: number; tokens: number };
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

        const { visitorId, dailyRequestLimit, reservedTokens } = parsed.data;
        const now = Date.now();
        const day = new Date(now).toISOString().slice(0, 10);
        const result = await this.ctx.storage.transaction(async (storage) => {
            const stored = await storage.get<DailyUsage>("daily");
            const daily =
                stored?.day === day ? stored : { day, count: 0, tokens: 0 };
            if (
                daily.count >= dailyRequestLimit ||
                daily.tokens + reservedTokens > DAILY_TOKEN_LIMIT
            ) {
                return {
                    allowed: false,
                    status: 429,
                    message: "今日实时演示额度已用完，可以观看离线示例。",
                    offline: true,
                };
            }
            const minute = (await storage.get<RequestWindow>("minute")) ?? {
                times: [],
            };
            minute.times = minute.times.filter(
                (time) => time > now - GLOBAL_COOLDOWN
            );
            if (minute.times.length)
                return {
                    allowed: false,
                    status: 429,
                    message: "实时演示正忙，请约一分钟后再试。",
                    retryAfter: 65,
                };

            const key = `${VISITOR_PREFIX}${visitorId}`;
            const visitor = (await storage.get<RequestWindow>(key)) ?? {
                times: [],
            };
            visitor.times = visitor.times.filter(
                (time) => time > now - VISITOR_WINDOW
            );
            if (
                visitor.times.length >= VISITOR_REQUEST_LIMIT ||
                visitor.times.some((time) => time > now - VISITOR_COOLDOWN)
            ) {
                return {
                    allowed: false,
                    status: 429,
                    message: "请稍等片刻，再提交下一条指令。",
                    retryAfter: 30,
                };
            }
            await storage.put({
                daily: {
                    day,
                    count: daily.count + 1,
                    tokens: daily.tokens + reservedTokens,
                },
                minute: { times: [now] },
                [key]: { times: [...visitor.times, now] },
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
