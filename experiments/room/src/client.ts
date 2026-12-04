import { z } from "zod";
import { API_PATHS, REQUEST_TIMEOUT_MS } from "./config";
import { validatePlan, type Plan } from "./room";

const statusSchema = z.object({ live: z.boolean() });
const responseSchema = z.object({
    plan: z.unknown().optional(),
    message: z.string().max(300).optional(),
    offline: z.boolean().optional(),
});

export class PlanRequestError extends Error {
    constructor(
        message: string,
        readonly offline = false
    ) {
        super(message);
        this.name = "PlanRequestError";
    }
}

export async function isLiveAvailable(): Promise<boolean> {
    try {
        const response = await fetch(API_PATHS.status, {
            signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) return false;
        return statusSchema.parse(await response.json()).live;
    } catch {
        return false;
    }
}

export async function requestPlan(instruction: string): Promise<Plan> {
    try {
        const response = await fetch(API_PATHS.attempt, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ instruction }),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        const data = responseSchema.parse(await response.json());
        if (!response.ok) {
            throw new PlanRequestError(
                data.message ?? "暂时无法生成，请稍后再试。",
                data.offline
            );
        }
        return validatePlan(data.plan);
    } catch (error) {
        if (error instanceof PlanRequestError) throw error;
        if (
            error instanceof Error &&
            (error.name === "TimeoutError" || error.name === "AbortError")
        ) {
            throw new PlanRequestError(
                "等待已超过十八秒，房间尚未改变。请稍后再试。",
                true
            );
        }
        // Never expose browser errors or an upstream HTML response in the Chinese UI.
        throw new PlanRequestError(
            "这次未能取得完整方案，房间尚未改变。请稍后再试。"
        );
    }
}
