type Context = {
    request: Request;
    env: { ROOM_AGENT?: { fetch(request: Request): Promise<Response> } };
};

export async function onRequest({ request, env }: Context): Promise<Response> {
    const path = new URL(request.url).pathname;
    const response = (value: unknown, status = 200) =>
        Response.json(value, {
            status,
            headers: {
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
            },
        });
    if (!env.ROOM_AGENT) {
        if (path === "/api/room/status" && request.method === "GET")
            return response({ live: false });
        return response(
            {
                message: "实时演示尚未接通，可以先观看离线示例。",
                offline: true,
            },
            503
        );
    }
    try {
        return await env.ROOM_AGENT.fetch(request);
    } catch {
        return response(
            { message: "实时演示暂时不可用，房间尚未改变。", offline: true },
            503
        );
    }
}
