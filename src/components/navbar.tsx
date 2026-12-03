"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
    { href: "/", label: "home" },
    { href: "/projects", label: "projects" },
    { href: "/art", label: "art" },
    { href: "/thoughts", label: "thoughts" },
];

export default function Navbar() {
    const pathname = usePathname();
    return (
        <header className="site-header">
            <Link href="/" className="site-brand" aria-label="canopy home">
                canopy<span> .</span>
            </Link>
            <nav aria-label="Main navigation">
                {items.map(({ href, label }) => {
                    const active =
                        href === "/"
                            ? pathname === "/"
                            : pathname.startsWith(href);
                    return (
                        <Link
                            key={href}
                            href={href}
                            aria-current={active ? "page" : undefined}
                        >
                            {label}
                        </Link>
                    );
                })}
            </nav>
        </header>
    );
}
