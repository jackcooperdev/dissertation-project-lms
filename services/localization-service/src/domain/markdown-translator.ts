import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkStringify from "remark-stringify";
import { visit } from "unist-util-visit";
import {DeepLClient, DeepLTranslator} from "../application/translators/deepl-translator.js";
import {Translator} from "../application/translators/translator.js";

export async function translateMarkdown(
    markdown: string,
    targetLang: string,
    translator: Translator | DeepLTranslator
): Promise<string> {
  const tree = unified().use(remarkParse).parse(markdown);

  const nodes: any[] = [];

  visit(tree, "text", node => {
    nodes.push(node);
  });

  for (const node of nodes) {
    const res = await translator.translate(node.value, targetLang);
    // @ts-ignore
    node.value = res.text;
  }

  return unified()
    .use(remarkStringify)
    .stringify(tree);
}
