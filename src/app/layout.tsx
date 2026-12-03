import type { Metadata } from "next";
import Backdrop from "@/components/backdrop";
import "./globals.css";

export const metadata: Metadata = {
    metadataBase: new URL("https://tinaw.me"),
    title: "canopy",
    description: "personal website",
};

export default function RootLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en">
            <body>
                <div className="site-root">
                    <Backdrop />
                    {children}
                </div>
            </body>
        </html>
    );
}
