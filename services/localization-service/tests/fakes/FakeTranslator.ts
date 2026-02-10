import { Translator } from "../../src/application/translators/translator.js";

export class FakeTranslator implements Translator {
  // @ts-ignore
    async translate(text: string, targetLang: string) {
    return {
      text: `[${targetLang}] ${text}`,
      language: targetLang,
      cached: false
    };
  }
}
