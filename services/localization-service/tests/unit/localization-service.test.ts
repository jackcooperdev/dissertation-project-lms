import { describe, it, expect } from "vitest";
import { LocalizationService } from "../../src/application/localization-service";

describe("LocalizationService (unit)", () => {
  it("returns original text for English", async () => {
    const svc = new LocalizationService();

    const res = await svc.translate("Hello", "en");

    expect(res.text).toBe("Hello");
    expect(res.language).toBe("en");
    expect(res.cached).toBe(false);
  });

  it("throws if text is empty", async () => {
    const svc = new LocalizationService();

    await expect(
      svc.translate("", "fr")
    ).rejects.toThrow("SOURCE_TEXT_EMPTY");
  });

  it("throws for unsupported language", async () => {
    const svc = new LocalizationService();

    await expect(
      svc.translate("Hello", "xx")
    ).rejects.toThrow("UNSUPPORTED_LANGUAGE");
  });

  it("caches translations", async () => {
    const svc = new LocalizationService();

    const first = await svc.translate("Hello", "fr");
    const second = await svc.translate("Hello", "fr");

    expect(first.text).toBe(second.text);
    expect(second.cached).toBe(true);
  });
});
