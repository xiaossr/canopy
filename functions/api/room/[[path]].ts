import { json } from "../../../experiments/room/worker/http";
import { API_PATHS } from "../../../experiments/room/src/config";

type Context = {
    request: Request;
    env: { ROOM_AGENT?: { fetch(request: Request): Promise<Response> } };
};

export async function onRequest({ request, env }: Context): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (!env.ROOM_AGENT) {
        if (path === API_PATHS.status && request.method === "GET")
            return json({ live: false });
        return json(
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
        return json(
            { message: "实时演示暂时不可用，房间尚未改变。", offline: true },
            503
        );
    }
}
