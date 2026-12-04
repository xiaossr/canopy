import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import PageShell from "@/components/page-shell";
import PostMeta from "@/components/post-meta";
import { mdxComponents } from "@/components/mdx-components";
import { getPostBySlug, type PostType } from "@/lib/posts";

export default function PostArticle({
    type,
    slug,
    backLabel,
}: {
    type: PostType;
    slug: string;
    backLabel: string;
}) {
    const post = getPostBySlug(type, slug);
    if (!post) notFound();
    return (
        <PageShell>
            <article className="post-article">
                <h1>{post.title}</h1>
                <PostMeta date={post.date} tags={post.tags} />
                {post.demo && (
                    <p className="project-demo-link">
                        <a href={post.demo} lang="zh-CN">
                            开始实验
                        </a>
                    </p>
                )}
                <div className="article-body">
                    <MDXRemote
                        source={post.content}
                        components={mdxComponents}
                    />
                </div>
            </article>
            <Link href={`/${type}`} className="back-link">
                <span className="back-link-arrow" aria-hidden="true">
                    ←
                </span>
                <span className="back-link-label">{backLabel}</span>
            </Link>
        </PageShell>
    );
}
