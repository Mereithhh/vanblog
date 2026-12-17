import mermaidPlugin from "@bytemd/plugin-mermaid";
import type { BytemdPlugin, BytemdViewerContext } from "bytemd";
import {
  applyMermaidThemeToTree,
  detectPaintIsDark,
  isDarkPaintTheme,
  mermaidInitConfig,
  watchMermaidContainers,
} from "../../utils/mermaidTheme";

type MermaidPluginFactory = (
  options?: Parameters<typeof mermaidPlugin>[0],
) => BytemdPlugin;

export function mermaidForViewer(
  options?: { theme?: string },
  createPlugin: MermaidPluginFactory = mermaidPlugin,
): BytemdPlugin {
  const official = createPlugin();
  return {
    ...official,
    viewerEffect(ctx: BytemdViewerContext) {
      const { markdownBody } = ctx;
      return bindMermaid(markdownBody, options?.theme, createPlugin, ctx);
    },
  };
}


export function bindMermaid(
  markdownBody: HTMLElement,
  theme?: string,
  createPlugin: MermaidPluginFactory = mermaidPlugin,
  // The official effect reads the original code nodes, not the source file.
  ctx: BytemdViewerContext = { markdownBody } as BytemdViewerContext,
) {
  const isDark =
    detectPaintIsDark(markdownBody) || isDarkPaintTheme(theme);
  const themed = createPlugin(mermaidInitConfig(isDark));
  applyMermaidThemeToTree(markdownBody, isDark);
  const cleanup = themed.viewerEffect?.(ctx);
  const stopWatch = watchMermaidContainers(markdownBody, isDark);
  return () => {
    if (typeof cleanup === "function") {
      cleanup();
    }
    stopWatch();
  };
}
