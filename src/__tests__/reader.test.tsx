import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import BeforeAfterToggle from "@/components/sandbox/BeforeAfterToggle";
import Sandbox from "@/components/sandbox/Sandbox";
import CardReader from "@/components/reader/CardReader";
import ReadingRuler from "@/components/reader/ReadingRuler";
import { buildModule } from "@/lib/nlp";
import { SAMPLES } from "@/data/samples";
import { PROFILE_INFO } from "@/lib/profiles";

const testModule = buildModule(
  "Kalimat pertama menjelaskan konsep dasar dengan cukup rinci. Kalimat kedua memberikan contoh penerapan konsep tersebut. Kalimat ketiga membahas langkah berikutnya. Kalimat keempat menyimpulkan seluruh pembahasan materi.",
  "Materi Uji",
)!;

afterEach(cleanup);

describe("CardReader", () => {
  it("menavigasi maju dan mundur serta memperbarui status kartu", () => {
    render(<CardReader module={testModule} />);

    expect(screen.getAllByText("Kartu 1 dari 2")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Selanjutnya" }));
    expect(screen.getAllByText("Kartu 2 dari 2")).toHaveLength(2);
    expect(screen.getByRole("status").textContent).toBe("Kartu 2 dari 2");

    fireEvent.click(screen.getByRole("button", { name: "Sebelumnya" }));
    expect(screen.getAllByText("Kartu 1 dari 2")).toHaveLength(2);
  });

  it("menonaktifkan navigasi pada batas pertama dan terakhir", () => {
    render(<CardReader module={testModule} />);

    expect(screen.getByRole("button", { name: "Sebelumnya" }).hasAttribute("disabled")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Selanjutnya" }));
    expect(screen.getByRole("button", { name: "Selanjutnya" }).hasAttribute("disabled")).toBe(true);
  });
});

describe("BeforeAfterToggle", () => {
  it("menampilkan sourceText persis dengan gaya dasar Standar", () => {
    const sourceText = "Baris pertama.\n\nBaris kedua tetap dipertahankan.";
    render(
      <BeforeAfterToggle
        module={buildModule(sourceText, "Perbandingan")!}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Teks asli" }));
    const original = screen.getByTestId("original-text");
    expect(original.textContent).toBe(sourceText);
    expect(original.classList.contains("ba-reader")).toBe(false);
    expect(original.style.whiteSpace).toBe("pre-wrap");
    expect(original.style.fontFamily).toContain("ui-sans-serif");
    expect(original.style.fontSize).toBe("18px");
  });

  it("meneruskan preferensi kecepatan TTS ke ReaderView", () => {
    const onRateChange = vi.fn();
    render(<BeforeAfterToggle module={testModule} rate={1} onRateChange={onRateChange} />);

    fireEvent.change(screen.getByRole("slider", { name: "Kecepatan baca" }), { target: { value: "1.5" } });
    expect(onRateChange).toHaveBeenCalledWith(1.5);
  });
});

describe("ReadingRuler", () => {
  it("menjaga tinggi pita konsisten dengan pilihan 1, 2, atau 3 baris", () => {
    render(<ReadingRuler lineHeight={32} containerHeight={160} />);

    for (const lines of [1, 2, 3]) {
      fireEvent.click(screen.getByRole("radio", { name: `${lines} baris` }));
      expect(screen.getByTestId("reading-ruler").style.height).toBe(`${lines * 32 + 4}px`);
    }
  });

  it("menaikkan dan menurunkan posisi satu line-height serta membatasi area", () => {
    render(<ReadingRuler lineHeight={32} containerHeight={160} />);
    const ruler = () => screen.getByTestId("reading-ruler");

    expect(ruler().style.top).toBe("0px");
    fireEvent.click(screen.getByRole("button", { name: "Turunkan pita" }));
    expect(ruler().style.top).toBe("32px");
    fireEvent.click(screen.getByRole("button", { name: "Naikkan pita" }));
    expect(ruler().style.top).toBe("0px");
    expect(screen.getByRole("button", { name: "Naikkan pita" }).hasAttribute("disabled")).toBe(true);

    for (let index = 0; index < 5; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Turunkan pita" }));
    }
    expect(ruler().style.top).toBe("124px");
    expect(screen.getByRole("button", { name: "Turunkan pita" }).hasAttribute("disabled")).toBe(true);
  });
});

describe("tata letak Sandbox", () => {
  it("memuat sampel pertama dan menutup pengaturan manual saat pertama dibuka", () => {
    render(<Sandbox />);

    expect(document.querySelector("#reader-title")?.textContent).toBe(SAMPLES[0].title);
    expect(screen.getByRole("button", { name: new RegExp(SAMPLES[0].title) }).getAttribute("aria-pressed")).toBe("true");

    const disclosure = screen.getByRole("button", { name: "Sesuaikan tampilan" });
    expect(disclosure.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("slider", { name: "Ukuran teks" })).toBeNull();

    fireEvent.click(disclosure);
    expect(disclosure.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("slider", { name: "Ukuran teks" })).not.toBeNull();
    expect(screen.getByRole("region", { name: "Latih pemahaman" })).not.toBeNull();
  });

  it("menampilkan deskripsi hanya untuk profil aktif dan mendahulukan pratinjau", () => {
    const { container } = render(<Sandbox />);

    expect(screen.queryByText(PROFILE_INFO.disleksia.description)).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /^Disleksia/ }));
    expect(screen.getByText(PROFILE_INFO.disleksia.description)).not.toBeNull();
    expect(screen.queryByText(PROFILE_INFO.standar.description)).toBeNull();

    const preview = screen.getByRole("region", { name: "Pratinjau baca" });
    const input = screen.getByRole("region", { name: "Pilih materi" });
    expect(preview.compareDocumentPosition(input)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(container.querySelector("fieldset.grid")).not.toBeNull();
  });
});

describe("mode fokus", () => {
  it("menghapus kontrol lain dari pohon aksesibilitas dan memulihkannya saat kembali", async () => {
    render(<Sandbox />);

    fireEvent.click(screen.getByRole("button", { name: /Fotosintesis/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Kartu" }));
    fireEvent.click(screen.getByRole("button", { name: "Mode fokus" }));

    expect(screen.queryByRole("tab", { name: "Materi contoh" })).toBeNull();
    expect(screen.queryByRole("radio", { name: /^Disleksia/ })).toBeNull();
    expect(screen.queryByRole("slider", { name: "Ukuran teks" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Latih pemahaman" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Kembali ke tampilan lengkap" }));
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Mode fokus" })));
    expect(screen.getByRole("tab", { name: "Materi contoh" })).not.toBeNull();
    expect(screen.getByRole("radio", { name: /^Disleksia/ })).not.toBeNull();
  });
});
