import { z } from "zod";
import { API_PATHS, MAX_INSTRUCTION_CHARACTERS } from "../src/config";
import { countCharacters } from "../src/room";
import {
    completePlan,
    completionPayload,
    reservedTokens,
    ModelError,
    MODEL,
} from "./groq";
import { json, unavailable, readRequestBody } from "./http";

export type Env = {
    GROQ_API_KEY?: string;
    RATE_SECRET?: string;
    QUOTA?: DurableObjectNamespace;
    GROQ_MODEL?: string;
    DAILY_REQUEST_LIMIT?: string;
};
type ConfiguredEnv = Env &
    Required<Pick<Env, "GROQ_API_KEY" | "RATE_SECRET" | "QUOTA">>;
const instructionSchema = z.strictObject({
    instruction: z
        .string()
        .refine(
            (text) =>
                text.trim().length > 0 &&
                countCharacters(text) <= MAX_INSTRUCTION_CHARACTERS
        ),
});

function isConfigured(env: Env): env is ConfiguredEnv {
    return Boolean(
        env.GROQ_API_KEY &&
        env.RATE_SECRET &&
        env.RATE_SECRET.length >= 32 &&
        env.QUOTA
    );
}

async function visitorId(request: Request, secret: string): Promise<string> {
    const encoder = new TextEncoder();
    const date = new Date().toISOString().slice(0, 10);
    const ip = request.headers.get("CF-Connecting-IP") ?? "local-preview";
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const signature = await crypto.subtle.sign(
        "HMAC",
        key,
        encoder.encode(`${date}:${ip}`)
    );
    return [...new Uint8Array(signature)]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

async function reserve(
    request: Request,
    payload: string,
    env: ConfiguredEnv
): Promise<Response | null> {
    const quota = env.QUOTA.get(env.QUOTA.idFromName("global"));
    const response = await quota.fetch(
        new Request("https://quota/reserve", {
            method: "POST",
            body: JSON.stringify({
                visitorId: await visitorId(request, env.RATE_SECRET),
                dailyRequestLimit: Math.max(
                    1,
                    Math.min(
                        40,
                        Math.floor(Number(env.DAILY_REQUEST_LIMIT) || 40)
                    )
                ),
                reservedTokens: reservedTokens(payload),
            }),
        })
    );
    if (!response.ok)
        return unavailable("额度检查暂时不可用，请观看离线示例。");
    const reservation = (await response.json()) as {
        allowed: boolean;
        status?: number;
        retryAfter?: number;
    };
    if (reservation.allowed) return null;
    return json(
        reservation,
        reservation.status ?? 429,
        reservation.retryAfter
            ? { "Retry-After": String(reservation.retryAfter) }
            : {}
    );
}

export async function handleApi(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === API_PATHS.status && request.method === "GET")
        return json({ live: isConfigured(env) });
    if (url.pathname !== API_PATHS.attempt)
        return json({ message: "没有找到这个接口。" }, 404);
    if (request.method !== "POST")
        return json({ message: "请通过页面提交指令。" }, 405, {
            Allow: "POST",
        });
    if (request.headers.get("Origin") !== url.origin)
        return json({ message: "请从本站页面提交指令。" }, 403);
    if (
        !request.headers
            .get("Content-Type")
            ?.toLowerCase()
            .startsWith("application/json")
    )
        return json({ message: "请求格式不正确。" }, 415);

    let instruction: string;
    try {
        const input = instructionSchema.safeParse(
            JSON.parse(await readRequestBody(request))
        );
        if (!input.success)
            return json({ message: "请提交一条一至八百字的整理指令。" }, 400);
        instruction = input.data.instruction;
    } catch {
        return json({ message: "请求内容无法读取，或超过长度限制。" }, 400);
    }
    if (!isConfigured(env))
        return unavailable("实时演示尚未配置完成，可以先观看离线示例。");
    if (env.GROQ_MODEL && env.GROQ_MODEL !== MODEL)
        return unavailable("模型配置需要核实，已暂停实时请求。");

    try {
        const payload = completionPayload(instruction);
        const denial = await reserve(request, payload, env);
        if (denial) return denial;
        return json({ plan: await completePlan(payload, env.GROQ_API_KEY) });
    } catch (error) {
        return error instanceof ModelError
            ? unavailable(error.message, error.status)
            : unavailable("这次方案未能通过检查，房间尚未改变。可以稍后再试。");
    }
}
