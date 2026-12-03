import fs from "node:fs";
import path from "node:path";
import previews from "@/generated/art-previews.json";

type Preview = { src: string; width: number; height: number };
export type Artwork = {
    src: string;
    thumbnailSrc: string;
    width: number;
    height: number;
    yearKey: string;
    name: string;
};
const previewIndex: Record<string, Preview> = previews;

export function getArtwork(filename: string): Artwork {
    const preview = previewIndex[filename];
    const date = filename.match(/^(\d{4})-\d{2}-\d{2}_\d{6}_/);
    const yearKey = date?.[1] ?? "Undated";
    const suffix = filename.replace(/^\d{4}-\d{2}-\d{2}_\d{6}_/, "").replace(/\.[^.]+$/, "");
    const meaningful = !/^(IMG_|[A-F\d]{8}-)/i.test(suffix);
    return {
        src: `/art/${filename}`,
        thumbnailSrc: preview?.src ?? `/art/${filename}`,
        width: preview?.width ?? 600,
        height: preview?.height ?? 800,
        yearKey,
        name: meaningful ? suffix.replace(/[_-]/g, " ") : "Drawing",
    };
}

export default function getImagesByCreation(subdir: string): Record<string, Artwork[]> {
    const directory = path.join(process.cwd(), "public", subdir);
    if (!fs.existsSync(directory)) return {};
    return fs.readdirSync(directory)
        .filter((name) => /\.(png|jpe?g|webp)$/i.test(name))
        .sort((a, b) => b.localeCompare(a))
        .map(getArtwork)
        .reduce<Record<string, Artwork[]>>((groups, image) => {
            (groups[image.yearKey] ||= []).push(image);
            return groups;
        }, {});
}
