import fetch from "node-fetch";

export interface DeepLResult {
  text: string;
}

export interface DeepLClient {
  translate(text: string, targetLang: string): Promise<DeepLResult>;
}

export class DeepLTranslator implements DeepLClient {
  private apiKey: string;
  private endpoint = "https://api-free.deepl.com/v2/translate";

  constructor(apiKey?: string) {
    if (!apiKey) {
      throw new Error("DEEPL_API_KEY_NOT_CONFIGURED");
    }
    this.apiKey = apiKey;
  }

  async translate(text: string, targetLang: string): Promise<DeepLResult> {
   const res = await fetch(this.endpoint, {
      method: "POST",
      headers: {
        "Authorization": `DeepL-Auth-Key ${this.apiKey}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        text,
        target_lang: targetLang.toUpperCase()
      })
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`DEEPL_ERROR: ${err}`);
    }

    const data: any = await res.json();

    return {
      text: data.translations[0].text,
    };
  }
}
