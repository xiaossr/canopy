const RESPONSE_HEADERS = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
};

export function json(
    data: unknown,
    status = 200,
    headers: Record<string, string> = {}
): Response {
    return Response.json(data, {
        status,
        headers: { ...RESPONSE_HEADERS, ...headers },
    });
}

export function unavailable(message: string, status = 503): Response {
    return json({ message, offline: true }, status);
}

export async function readRequestBody(
    request: Request,
    maxBytes = 16_384
): Promise<string> {
    if (
        Number(request.headers.get("Content-Length")) > maxBytes ||
        !request.body
    ) {
        throw new Error("请求内容为空或过长。");
    }
    const reader = request.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0;
    let text = "";
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) return text + decoder.decode();
            bytes += value.byteLength;
            if (bytes > maxBytes) {
                await reader.cancel();
                throw new Error("请求内容过长。");
            }
            text += decoder.decode(value, { stream: true });
        }
    } finally {
        reader.releaseLock();
    }
}
