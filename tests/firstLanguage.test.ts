import { describe, expect, it } from "vitest";
import { loadPreferences } from "../src/app/appPreferences";
import { chooseFirstLanguage } from "../src/i18n/firstLanguage";

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

const languageAfterFirstStart = (deviceLanguage: string) => {
  const storage = memoryStorage();
  chooseFirstLanguage(storage, deviceLanguage);
  return loadPreferences(storage).uiLanguage;
};

describe("chooseFirstLanguage", () => {
  it("speaks English on a device that is not Nordic", () => {
    expect(languageAfterFirstStart("en-US")).toBe("en");
    expect(languageAfterFirstStart("fr-FR")).toBe("en");
  });

  it("speaks Swedish on a Swedish, Norwegian or Danish device", () => {
    expect(["sv-SE", "nb-NO", "da"].map(languageAfterFirstStart)).toEqual(["sv", "sv", "sv"]);
  });

  it("leaves a writer who already uses Skrivro as they were", () => {
    const storage = memoryStorage({ "skrivro.app": '{"isOnboardingDone":true}' });

    chooseFirstLanguage(storage, "en-US");

    expect(loadPreferences(storage).uiLanguage).toBe("sv");
  });
});
