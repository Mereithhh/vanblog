import type { GetServerSideProps } from "next";
import { config } from "../utils/loadConfig";

// Next matches named routes and public assets before this single-segment alias.
// Only pages explicitly enabled by the admin can be served here.
export const getServerSideProps: GetServerSideProps = async ({ params, res }) => {
  const slug = String(params?.alias || "");
  if (!/^[a-zA-Z0-9_-]+(?:\.(?:txt|html))?$/i.test(slug)) return { notFound: true };
  const target = await fetch(config.baseUrl + "api/public/short-page/" + encodeURIComponent(slug));
  if (target.status !== 200) return { notFound: true };
  const { kind, content } = await target.json();
  if (!["text", "html"].includes(kind) || typeof content !== "string") return { notFound: true };
  res.setHeader(
    "Content-Type",
    kind === "text" ? "text/plain; charset=utf-8" : "text/html; charset=utf-8",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  res.end(content);
  return { props: {} };
};
export default function CustomAlias() {
  return null;
}
