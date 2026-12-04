const COOKIE_NAME = "room_visitor";
const encoder = new TextEncoder();

function hex(bytes: ArrayBuffer): string {
    return [...new Uint8Array(bytes)]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}

// A signed, anonymous session cookie keeps people on the same network separate.
// Daily signatures expire old identities without storing IP addresses or instructions.
export async function identifyVisitor(request: Request, secret: string) {
    const day = new Date().toISOString().slice(0, 10);
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign", "verify"]
    );
    const cookie = request.headers
        .get("Cookie")
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${COOKIE_NAME}=`))
        ?.slice(COOKIE_NAME.length + 1);
    const match = cookie?.match(/^([a-f0-9]{32})\.([a-f0-9]{64})$/);
    if (match) {
        const signature = Uint8Array.from(match[2].match(/../g)!, (pair) =>
            parseInt(pair, 16)
        );
        if (
            await crypto.subtle.verify(
                "HMAC",
                key,
                signature,
                encoder.encode(`${day}:${match[1]}`)
            )
        )
            return { visitorId: match[2], setCookie: undefined };
    }
    const token = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    const signature = hex(
        await crypto.subtle.sign("HMAC", key, encoder.encode(`${day}:${token}`))
    );
    return {
        visitorId: signature,
        setCookie: `${COOKIE_NAME}=${token}.${signature}; Path=/api/room; HttpOnly; Secure; SameSite=Strict`,
    };
}
