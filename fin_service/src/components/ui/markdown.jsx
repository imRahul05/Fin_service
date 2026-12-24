import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/** Renders AI Markdown safely: no raw HTML, links open in a new tab. */
export function Markdown({ children, className }) {
  return (
    <div className={cn("prose-fin", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          // eslint-disable-next-line no-unused-vars
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer nofollow" />,
        }}
      >
        {children || ""}
      </ReactMarkdown>
    </div>
  );
}

export default Markdown;
