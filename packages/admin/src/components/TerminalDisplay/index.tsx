import convert from 'ansi-to-html';

// escapeXML: true prevents stored XSS when log lines contain untrusted input (e.g. crafted headers, #615).
const ansiToHtml = new convert({ escapeXML: true });

export default function ({ content }: { content: string }) {
  return (
    <code
      dangerouslySetInnerHTML={{
        __html: (content || '')
          .split('\n')
          .map((s) => ansiToHtml.toHtml(s))
          .join('<br/>'),
      }}
    />
  );
}
