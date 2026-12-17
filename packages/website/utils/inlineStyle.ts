// <style> is raw text in HTML. React 18 escapes quotes in text children,
// breaking attribute selectors and quoted fonts until Next updates the head.
// Escape the opening '<' of an end tag as CSS so it cannot end the element.
export function inlineStyle(css: string) {
  return { __html: css.replace(/<(?=\/style[\t\n\f\r />])/gi, "\\3c ") };
}
