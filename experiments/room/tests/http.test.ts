import test from "node:test";
import assert from "node:assert/strict";
import { readRequestBody } from "../worker/http";

function streamedRequest(chunks: Uint8Array[], cancel?: () => void): Request {
    return new Request("https://example.test", {
        method: "POST",
        // Deliberately understate length: the reader must enforce actual streamed bytes.
        headers: { "Content-Length": "1" },
        body: new ReadableStream({
            start(controller) {
                for (const chunk of chunks) controller.enqueue(chunk);
                if (!cancel) controller.close();
            },
            cancel,
        }),
        duplex: "half",
    } as RequestInit);
}

test("正文读取正确处理跨分块的中文字符", async () => {
    const bytes = new TextEncoder().encode("请整理房间。");
    const request = streamedRequest([
        bytes.slice(0, 2),
        bytes.slice(2, 7),
        bytes.slice(7),
    ]);
    assert.equal(await readRequestBody(request), "请整理房间。");
});

test("超长流式正文会中止读取，不信任请求头中的长度", async () => {
    let cancelled = false;
    const request = streamedRequest(
        [new Uint8Array(4), new Uint8Array(5)],
        () => {
            cancelled = true;
        }
    );
    await assert.rejects(readRequestBody(request, 8), /过长/);
    assert.equal(cancelled, true);
});
