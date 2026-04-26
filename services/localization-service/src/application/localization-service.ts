import { translateMarkdown } from "../domain/markdown-translator.js";
import { DeepLTranslator, DeepLClient } from "./translators/deepl-translator.js";
import { decodeBase64, encodeBase64 } from "../domain/base64.js";
import {Translator} from "./translators/translator.js";

const SUPPORTED_LANGS = ["en", "fr", "de", "es"];

type CacheEntry = {
  textBase64: string;
};

export class LocalizationService {
  private cache = new Map<string, CacheEntry>();
  private translator: Translator | DeepLTranslator;

  constructor(translator?: Translator) {
    this.translator =
      translator ??
      new DeepLTranslator(process.env.DEEPL_API_KEY);
  }


  async translate(pageContentBase64: string, targetLang: string) {
    if (!pageContentBase64 || pageContentBase64.trim() === "") {
      throw new Error("SOURCE_TEXT_EMPTY");
    }

    if (!SUPPORTED_LANGS.includes(targetLang)) {
      throw new Error("UNSUPPORTED_LANGUAGE");
    }

    // Decode base64 → markdown
    const markdown = decodeBase64(pageContentBase64);

    if (targetLang === "en") {
      return {
        text: pageContentBase64,
        language: "en",
        cached: false,
      };
    }

    const cacheKey = `${targetLang}:${pageContentBase64}`;

    if (this.cache.has(cacheKey)) {
      return {
        text: this.cache.get(cacheKey)!.textBase64,
        language: targetLang,
        cached: true,
      };
    }

    // Translate markdown
    const translatedMarkdown = await translateMarkdown(
      markdown,
      targetLang,
      this.translator
    );

    // Encode back to base64
    const translatedBase64 = encodeBase64(translatedMarkdown);

    this.cache.set(cacheKey, { textBase64: translatedBase64 });

    return {
      text: translatedBase64,
      language: targetLang,
      cached: false,
    };
  }
}
