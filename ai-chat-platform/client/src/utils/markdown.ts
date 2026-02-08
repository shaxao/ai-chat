import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import markdownItMathjax3 from 'markdown-it-mathjax3';

const md: any = new MarkdownIt({
  html: true, // Enable HTML tags in source (needed for mermaid divs)
  linkify: true,
  typographer: true,
  highlight: function (str: string, lang: string): string {
    if (lang === 'mermaid') {
      return `<div class="mermaid">${str}</div>`;
    }

    if (lang && hljs.getLanguage(lang)) {
      try {
        return '<pre class="hljs"><code>' +
          hljs.highlight(str, { language: lang, ignoreIllegals: true }).value +
          '</code></pre>';
      } catch (__) { }
    }

    return '<pre class="hljs"><code>' + md.utils.escapeHtml(str) + '</code></pre>';
  }
});

md.use(markdownItMathjax3);

export default md;
