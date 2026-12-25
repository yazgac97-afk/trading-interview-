// 8.10.2: more air in answers (in the app and in OneNote / Word copies).
// Labelled blocks ("**Says:** …", "**Simple numbers:** …") that the model wrote on consecutive lines become separate
// paragraphs; a lone "." left after a displayed equation is dropped; <details> blocks get blank lines around them.
export function tidyMd(md) {
  const parts = String(md ?? '').split(/(```[\s\S]*?(?:```|$))/)
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i]
      // a bold label at the start of a line ("**Label:**" or "**Label.**") starts its own paragraph
      .replace(/([^\n])\n(?=(?:> )?\*\*[^*\n]{1,48}[:.]\*\*)/g, '$1\n\n')
      // "$$ … $$." → no orphan full stop / comma on its own line
      .replace(/(\$\$[\s\S]+?\$\$)[ \t]*\n?[ \t]*[.,;](?=[ \t]*(\n|$))/g, '$1')
      // <details> / </details> on their own, with blank lines around
      .replace(/([^\n])\n?(<details>)/g, '$1\n\n$2')
      .replace(/(<\/details>)\n?([^\n])/g, '$1\n\n$2')
  }
  return parts.join('')
}
