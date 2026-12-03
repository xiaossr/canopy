"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { OceanEngine } from "@/lib/ocean/engine";
import type { SharkSpec } from "@/lib/ocean/world";

// Match character-ocean’s default roster: three gentle swimmers and two sharks.
const OCEAN_ROSTER: SharkSpec[] = [
    { kind: "whaleshark", size: 1 },
    { kind: "manta", size: 0.83 },
    { kind: "hammerhead", size: 0.86 },
    { kind: "sunfish", size: 0.64 },
    { kind: "classic", size: 0.78 },
];

export default function Backdrop() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const pathname = usePathname();

    useEffect(() => {
        let cancelled = false;
        let engine: OceanEngine | undefined;
        async function start() {
            const { OceanEngine } = await import("@/lib/ocean/engine");
            await document.fonts.load("500 16px OceanHanzi");
            if (cancelled || !canvasRef.current) return;
            engine = new OceanEngine(canvasRef.current, OCEAN_ROSTER);
            engine.setTheme(false);
            engine.setRenderMode("hanzi");
            engine.setSpeed(0.65);
            engine.setSharks(OCEAN_ROSTER);
        }
        start().catch(() => {
            // The paper background remains usable if canvas is unavailable.
        });
        return () => {
            cancelled = true;
            engine?.destroy();
        };
    }, []);

    return (
        <div
            className={`ocean-backdrop ${pathname === "/" ? "ocean-home" : "ocean-quiet"}`}
            aria-hidden="true"
        >
            <canvas ref={canvasRef} />
        </div>
    );
}
