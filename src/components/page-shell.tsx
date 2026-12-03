import Navbar from "@/components/navbar";
import Footer from "@/components/footer";

export default function PageShell({
    mainClassName = "content-page",
    children,
}: {
    mainClassName?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="site-shell">
            <a className="skip-link" href="#main-content">
                Skip to content
            </a>
            <Navbar />
            <main id="main-content" className={`page-main ${mainClassName}`}>
                {children}
            </main>
            <Footer />
        </div>
    );
}
