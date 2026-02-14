import { marked } from "marked";
import DOMPurify from "dompurify";
import "./MarkdownRenderer.css";

export default function MarkdownRenderer({ content }) {
  if (!content) {
    return <div>No content to display.</div>;
  }

  // Configure marked options
  marked.setOptions({
    breaks: true,
    gfm: true,
  });

  // Parse markdown to HTML
  let html = marked(content);

  // Sanitize HTML to prevent XSS attacks
  const sanitized = DOMPurify.sanitize(html);

  return (
    <div
      className="markdown-content"
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}
