import { useContext } from "react";
import { ReaderHead } from "../utils/readerStyles";
import { Html, Main, NextScript } from "next/document";
import { EARLY_NAVIGATION } from "../utils/earlyNavigation";
import { THEME_INIT_SCRIPT } from "../utils/theme";

export default function Document() {
  const context = useContext(ReaderHead.contextType);
  const document = (
    <Html lang="zh" suppressHydrationWarning>
      <ReaderHead>
        <script
          id="vanblog-theme-init"
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
        <script dangerouslySetInnerHTML={{ __html: EARLY_NAVIGATION }} />
      </ReaderHead>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );

  // Standalone embeds its build-time assetPrefix in server.js. Docker can set
  // a different CDN on startup, including for pages regenerated after startup.
  const assetPrefix = process.env.VAN_BLOG_CDN_URL?.trim().replace(/\/+$/, "");
  if (!assetPrefix || context.assetPrefix === assetPrefix || process.env.NODE_ENV !== "production") {
    return document;
  }
  const value = {
    ...context,
    assetPrefix,
    __NEXT_DATA__: { ...context.__NEXT_DATA__, assetPrefix },
  };
  return <ReaderHead.contextType.Provider value={value}>{document}</ReaderHead.contextType.Provider>;
}
