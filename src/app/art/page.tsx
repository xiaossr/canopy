import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Image from "next/image";
import PageShell from "@/components/page-shell";
import getImagesByCreation from "@/lib/gallery";

export const metadata: Metadata = { title: "art — canopy" };

export default function ArtPage() {
    const groups = getImagesByCreation("art");
    const years = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    const artworks = years.flatMap((year) => groups[year]);
    return (
        <PageShell mainClassName="art-page">
            <header className="art-heading">
                <h1>art</h1>
                {years.length > 0 && (
                    <span>
                        {years[years.length - 1]}–{years[0]}
                    </span>
                )}
            </header>
            <div
                className="art-gallery"
                aria-label="Drawings, newest first, left to right"
            >
                {artworks.map((image, index) => (
                    <figure
                        key={image.src}
                        className="artwork"
                        style={
                            {
                                "--art-ratio": image.width / image.height,
                            } as CSSProperties
                        }
                    >
                        <Image
                            src={image.thumbnailSrc}
                            alt={`${image.name}, ${image.yearKey}`}
                            width={image.width}
                            height={image.height}
                            sizes="(max-width: 400px) 45vw, (max-width: 700px) 40vw, 190px"
                            loading={index < 4 ? "eager" : "lazy"}
                        />
                        <figcaption className="sr-only">
                            {image.yearKey}
                        </figcaption>
                    </figure>
                ))}
            </div>
        </PageShell>
    );
}
