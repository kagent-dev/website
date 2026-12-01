import { visit } from "unist-util-visit";

const MARKER = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][^\S\n]*(?:\n|$)/;

/**
 * Recognize GitHub-style alerts:
 *
 *   > [!WARNING]
 *   > Text of the warning.
 *
 * The marker line is removed and the blockquote gets a `data-callout`
 * attribute ("note", "tip", "important", "warning" or "caution"), which a
 * `blockquote` component can use to draw a callout. Build guides do; anywhere
 * else the blockquote renders as before, minus the marker.
 */
export function remarkGithubAlerts() {
  return (tree) => {
    visit(tree, "blockquote", (node) => {
      const paragraph = node.children[0];
      if (paragraph?.type !== "paragraph") return;
      const text = paragraph.children[0];
      if (text?.type !== "text") return;
      const match = MARKER.exec(text.value);
      if (!match) return;

      text.value = text.value.slice(match[0].length);
      if (!text.value) paragraph.children.shift();
      if (paragraph.children.length === 0) node.children.shift();

      node.data = {
        ...node.data,
        hProperties: { ...node.data?.hProperties, "data-callout": match[1].toLowerCase() },
      };
    });
  };
}

// Default export so @next/mdx can load this plugin from a path string (Turbopack)
export default remarkGithubAlerts;
