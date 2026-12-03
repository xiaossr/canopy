import type { Post } from "@/lib/posts";

export default function PostMeta({
    date,
    tags,
    className = "",
}: Pick<Post, "date" | "tags"> & { className?: string }) {
    return (
        <div className={`post-meta ${className}`}>
            {date && <time dateTime={date}>{date}</time>}
            {tags.map((tag) => (
                <span key={tag}>{tag}</span>
            ))}
        </div>
    );
}
