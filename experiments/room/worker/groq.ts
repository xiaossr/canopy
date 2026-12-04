import { z } from "zod";
import { MODEL_TIMEOUT_MS } from "../src/config";
import { validatePlan, type Plan } from "../src/room";
import { outputSchema, SYSTEM_PROMPT } from "./prompt";

export const MODEL = "qwen/qwen3.8-27b";
const MAX_OUTPUT_TOKENS = 1600;
const completionSchema = z.object({
    choices: z
        .array(
            z.object({
                finish_reason: z.literal("stop"),
                message: z.object({ content: z.string() }),
            })
        )
        .min(1),
});
const planEnvelope = z.object({ actions: z.array(z.unknown()) }).passthrough();
const finishAction = z.strictObject({
    type: z.literal("finish"),
    itemId: z.null(),
    to: z.null(),
});

export class ModelError extends Error {
    constructor(
        message: string,
        readonly status = 503
    ) {
        super(message);
    }
}

export function completionPayload(instruction: string): string {
    return JSON.stringify({
        model: MODEL,
        messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: JSON.stringify({ instruction }) },
        ],
        reasoning_effort: "none",
        temperature: 0.45,
        max_completion_tokens: MAX_OUTPUT_TOKENS,
        stream: false,
        response_format: {
            type: "json_schema",
            json_schema: {
                name: "room_plan",
                strict: true,
                schema: outputSchema,
            },
        },
    });
}

export function reservedTokens(payload: string): number {
    // Reserve by UTF-8 byte count plus the output limit and framing allowance.
    // This intentionally overestimates usage; unknown upstream usage is not refunded.
    return (
        new TextEncoder().encode(payload).byteLength + MAX_OUTPUT_TOKENS + 512
    );
}

export async function completePlan(
    payload: string,
    apiKey: string
): Promise<Plan> {
    let response: Response;
    try {
        response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
                body: payload,
            }
        );
    } catch (error) {
        if (
            error instanceof Error &&
            (error.name === "TimeoutError" || error.name === "AbortError")
        ) {
            throw new ModelError("模型在十五秒内未返回方案，房间尚未改变。");
        }
        throw error;
    }
    if (response.status === 429)
        throw new ModelError(
            "免费模型额度暂时不足，可以稍后再试，或观看离线示例。",
            429
        );
    if (!response.ok)
        throw new ModelError("模型服务暂时不可用，房间尚未改变。");

    const completion = completionSchema.safeParse(await response.json());
    if (!completion.success)
        throw new ModelError("这次方案没有完整生成，房间尚未改变。");
    const raw = planEnvelope.parse(
        JSON.parse(completion.data.choices[0].message.content)
    );
    return validatePlan({
        ...raw,
        actions: raw.actions.map((action) =>
            // The provider requires nullable fields on finish; the domain action needs none.
            finishAction.safeParse(action).success ? { type: "finish" } : action
        ),
    });
}
