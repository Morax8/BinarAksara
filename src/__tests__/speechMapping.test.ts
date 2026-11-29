import { describe, expect, it } from "vitest";
import { charIndexToTokenIndex } from "@/lib/tts/speaker";

describe("charIndexToTokenIndex", () => {
  const tokens = ["Halo,", "dunia!", "Apa", "kabar?"];

  it("memetakan indeks di awal, tengah, dan akhir kata", () => {
    expect(charIndexToTokenIndex(tokens.join(" "), tokens, 0)).toBe(0);
    expect(charIndexToTokenIndex(tokens.join(" "), tokens, 2)).toBe(0);
    expect(charIndexToTokenIndex(tokens.join(" "), tokens, 4)).toBe(0);
    expect(charIndexToTokenIndex(tokens.join(" "), tokens, 6)).toBe(1);
    expect(charIndexToTokenIndex(tokens.join(" "), tokens, 10)).toBe(1);
    expect(charIndexToTokenIndex(tokens.join(" "), tokens, 19)).toBe(3);
  });

  it("mengabaikan spasi berlebih antar token berdasarkan teks sumber", () => {
    const text = "Satu.\n\n\nDua kata berikutnya.";
    const tokens = ["Satu.", "Dua", "kata", "berikutnya."];
    expect(charIndexToTokenIndex(text, tokens, text.indexOf("kata"))).toBe(2);
    expect(charIndexToTokenIndex(text, tokens, text.indexOf("berikutnya"))).toBe(3);
    expect(charIndexToTokenIndex(text, tokens, text.indexOf("Dua") - 1)).toBeNull();
  });

  it("mengembalikan null di luar teks", () => {
    expect(charIndexToTokenIndex(tokens.join(" "), tokens, -1)).toBeNull();
    expect(charIndexToTokenIndex(tokens.join(" "), tokens, 100)).toBeNull();
  });
});
