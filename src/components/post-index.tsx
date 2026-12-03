import Link from "next/link";
import PageShell from "@/components/page-shell";
import PostMeta from "@/components/post-meta";
import { getAllPosts, type PostType } from "@/lib/posts";

export default function PostIndex({
    type,
    title,
    intro,
}: {
    type: PostType;
    title: string;
    intro: string;
}) {
    const entries = getAllPosts(type);
    return (
        <PageShell>
            <header className="content-heading">
                <h1>{title}</h1>
                <p>{intro}</p>
            </header>
            <ul className="post-list">
                {entries.map((post) => (
                    <li key={post.slug}>
                        <h2>
                            <Link href={`/${type}/${post.slug}`}>
                                {post.title}
                            </Link>
                        </h2>
                        <PostMeta date={post.date} tags={post.tags} />
                        <p>{post.summary}</p>
                    </li>
                ))}
            </ul>
        </PageShell>
    );
}
