import { animate } from "motion";
import type { Point } from "./layout";

export class RoomAnimator {
    private active: ReturnType<typeof animate> | null = null;
    private skipped = false;
    private readonly preference = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    get reducedMotion(): boolean {
        return this.preference.matches;
    }

    start(): void {
        this.skipped = false;
    }

    skip(): void {
        this.skipped = true;
        this.active?.complete();
    }

    async move(element: Element, from: Point, to: Point): Promise<void> {
        if (this.reducedMotion || this.skipped) return;

        const transform = (point: Point) => `translate(${point.x} ${point.y})`;
        element.classList.add("moving");
        try {
            this.active = animate(0, 1, {
                duration: 0.62,
                ease: [0.25, 0.1, 0.25, 1],
                onUpdate: (progress) =>
                    element.setAttribute(
                        "transform",
                        transform({
                            x: from.x + (to.x - from.x) * progress,
                            y: from.y + (to.y - from.y) * progress,
                        })
                    ),
            });
            await this.active;
        } finally {
            element.setAttribute("transform", transform(to));
            element.classList.remove("moving");
            this.active = null;
        }
    }
}
