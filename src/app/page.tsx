import Image from "next/image";
import Link from "next/link";
import PageShell from "@/components/page-shell";
import { getArtwork } from "@/lib/gallery";

export default function Home() {
    const dove = getArtwork("2026-08-21_163658_dove.png");
    const sunflower = getArtwork("2025-12-30_170541_sunflower.png");
    return (
        <PageShell mainClassName="home-page">
            <section className="home-intro" aria-labelledby="home-title">
                <h1 id="home-title">
                    Tina <em>Wang</em>
                </h1>
                <p>
                    Hi! I&apos;m Tina, and I&apos;m currently a junior at MIT
                    studying computer science and engineering. I&apos;m
                    interested in systems, AI, and works that intersect computer
                    science and other fields. Before this, I represented the USA
                    at the European Girls&apos; Olympiad in Informatics.
                </p>
                <p className="home-secondary">
                    My goal is to experience myriads of different perspectives
                    and ideas (and to share my own as well!).
                </p>
                <div className="social-links">
                    <a href="mailto:txw@mit.edu">email</a>
                    <a href="https://github.com/xiaossr">github</a>
                    <a href="https://www.linkedin.com/in/tina-x-wang/">
                        linkedin
                    </a>
                </div>
            </section>
            <div
                className="home-collage"
                aria-label="A few drawings; explore the art collection"
            >
                <div className="collage-pink-paper" aria-hidden="true" />
                <div className="collage-grid-paper" aria-hidden="true" />
                <Link
                    href="/art"
                    className="collage-poster"
                    aria-label="Explore the art collection"
                >
                    <Image
                        src={dove.thumbnailSrc}
                        alt="A painted figure with white doves against a blue background"
                        width={dove.width}
                        height={dove.height}
                        priority
                        sizes="(max-width: 700px) 195px, 225px"
                    />
                </Link>
                <Link
                    href="/art"
                    className="collage-pencil"
                    aria-label="Browse more drawings"
                >
                    <Image
                        src={sunflower.thumbnailSrc}
                        alt="A painted portrait with yellow sunflowers against a blue background"
                        width={sunflower.width}
                        height={sunflower.height}
                        sizes="130px"
                    />
                </Link>
                <span className="collage-star" aria-hidden="true" />
                <span className="collage-note" aria-hidden="true">
                    hello!
                </span>
                <span className="collage-cross" aria-hidden="true">
                    +
                </span>
            </div>
        </PageShell>
    );
}
