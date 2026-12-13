import Head from "next/head";
import { useRouter } from "next/router";
import Navbar from "./Navbar";

export default function Layout({ children }: { children: React.ReactNode }) {
  const { pathname } = useRouter();
  const authPage = ["/", "/signup", "/reset-password"].includes(pathname);
  return <>
    <Head><title>Property Manager</title><meta name="description" content="Manage rental properties, tenants, payments, and expenses in one place." /></Head>
    <a href="#main-content" className="skip-link">Skip to content</a>
    {!authPage && <Navbar />}
    <div id="main-content" className={authPage ? "auth-layout" : "app-content"}>{children}</div>
    {!authPage && <footer className="app-footer">Property Manager <span>Your portfolio, in perspective.</span></footer>}
  </>;
}
