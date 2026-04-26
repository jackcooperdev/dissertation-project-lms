import { describe, it, expect, vi, beforeEach } from "vitest";
import { LocalizationService } from "../../src/application/localization-service.js";
import * as markdownTranslator from "../../src/domain/markdown-translator.js";

describe("LocalizationService (unit)", () => {
    const translator = {
        translate: vi.fn(),
    };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("throws SOURCE_TEXT_EMPTY for empty input", async () => {
        const service = new LocalizationService(translator as any);

        await expect(service.translate("", "fr")).rejects.toThrow("SOURCE_TEXT_EMPTY");
    });

    it("throws UNSUPPORTED_LANGUAGE for invalid language", async () => {
        const service = new LocalizationService(translator as any);

        await expect(service.translate("SGVsbG8=", "it")).rejects.toThrow("UNSUPPORTED_LANGUAGE");
    });

    it("returns input unchanged for english translation", async () => {
        const service = new LocalizationService(translator as any);

        const result = await service.translate("SGVsbG8=", "en");

        expect(result).toEqual({
            text: "SGVsbG8=",
            language: "en",
            cached: false,
        });
        expect(translator.translate).not.toHaveBeenCalled();
    });

    it("translates markdown and caches the result", async () => {
        const service = new LocalizationService(translator as any);

        const translateSpy = vi
            .spyOn(markdownTranslator, "translateMarkdown")
            .mockResolvedValue("SGVsbG8sIGZyIQ==");

        const first = await service.translate("IyBIZWxsbw==", "fr");
        const second = await service.translate("IyBIZWxsbw==", "fr");
        console.log(first);
        expect(first).toEqual({
            text: "U0dWc2JHOHNJR1p5SVE9PQ==",
            language: "fr",
            cached: false,
        });

        expect(second).toEqual({
            text: "U0dWc2JHOHNJR1p5SVE9PQ==",
            language: "fr",
            cached: true,
        });

        expect(translateSpy).toHaveBeenCalledTimes(1);
    });
});