import Link from "next/link";

export const linkClassName = "article-link";
export const mdxComponents = {
    a: ({ href, children, ...props }: React.ComponentProps<"a">) => (
        <Link href={href || "#"} className={linkClassName} {...props}>
            {children}
        </Link>
    ),
};
