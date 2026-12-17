import Image from "next/image";
import Head from "next/head";
import Link from "next/link";
import { useLocale } from "../utils/localeContext";

export default function (props: { name?: string }) {
  const { t, tf } = useLocale();
  const label = tf("notFoundText", { name: props?.name ? props.name : t("pageWord") });
  return (
    <>
      <Head>
        <title>{label}</title>
        <link rel="icon" type="image/svg+xml" href="/logo-16.svg" />
      </Head>
      <div
        className="flex items-center justify-center"
        style={{ top: 0, left: 0, bottom: 0, right: 0, position: "absolute" }}
      >
        <div
          className="flex flex-col items-center justify-center select-none"
          style={{ transform: "translateY(-30%)" }}
        >
          <Image alt="logo" src="/logo.svg" width={200} height={200} />
          <div className="mt-4 text-gray-600 font-base text-xl dark:text-dark">
            {label}
          </div>
          <Link href="/">
            <div className="mt-4 ua ua-link text-base text-gray-600 dark:text-dark">
              {t("backHome")}
            </div>
          </Link>
        </div>
      </div>
    </>
  );
}
