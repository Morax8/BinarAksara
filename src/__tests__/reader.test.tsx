import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import BeforeAfterToggle from "@/components/sandbox/BeforeAfterToggle";
import Sandbox from "@/components/sandbox/Sandbox";
import CardReader from "@/components/reader/CardReader";
import ReadingRuler from "@/components/reader/ReadingRuler";
import WordSpan from "@/components/reader/WordSpan";
import SpeechControls from "@/components/tts/SpeechControls";
import { buildModule } from "@/lib/nlp";
import { SAMPLES } from "@/data/samples";
import { PROFILE_INFO } from "@/lib/profiles";

const testModule = buildModule(
  "Kalimat pertama menjelaskan konsep dasar dengan cukup rinci. Kalimat kedua memberikan contoh penerapan konsep tersebut. Kalimat ketiga membahas langkah berikutnya. Kalimat keempat menyimpulkan seluruh pembahasan materi.",
  "Materi Uji",
)!;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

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

describe("status TTS", () => {
  it("menjelaskan fallback tanpa boundary tanpa menjanjikan sinkronisasi kata", () => {
    render(
      <SpeechControls
        status="playing"
        mode="timing"
        rate={1}
        availability={{ supported: true, message: "Voice mock." }}
        onPlay={vi.fn()}
        onPause={vi.fn()}
        onResume={vi.fn()}
        onStop={vi.fn()}
        onRateChange={vi.fn()}
      />,
    );
    expect(screen.getByText(/tidak memberi posisi kata/)).not.toBeNull();
    expect(screen.getByText(/sorotan per kata tidak ditampilkan/)).not.toBeNull();
    expect(screen.queryByText(/estimasi|sinkron/)).toBeNull();
  });

  it("indikator kartu fallback tidak membuat highlight kata", () => {
    render(<WordSpan tokens={[{ text: "Satu" }, { text: "dua" }]} activeTokenIndex={null} />);
    expect(document.querySelector(".ba-word-active")).toBeNull();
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

    disclosure.focus();
    fireEvent.click(disclosure);
    expect(disclosure.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("slider", { name: "Ukuran teks" })).not.toBeNull();
    expect(document.activeElement).toBe(disclosure);
    expect(screen.getByRole("region", { name: "Latih pemahaman" })).not.toBeNull();
    fireEvent.click(disclosure);
    expect(screen.queryByRole("slider", { name: "Ukuran teks" })).toBeNull();
    expect(document.activeElement).toBe(disclosure);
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

  it("menempatkan disclosure setelah input dan panel setelah disclosure pada desktop serta mobile", () => {
    const { container } = render(<Sandbox />);
    const preview = screen.getByRole("region", { name: "Pratinjau baca" });
    const input = screen.getByRole("region", { name: "Pilih materi" });
    const disclosure = screen.getByRole("button", { name: "Sesuaikan tampilan" });
    const leftColumn = input.parentElement;

    expect(leftColumn?.className).toContain("md:col-start-1");
    expect(leftColumn?.className).toContain("md:row-start-1");
    expect(leftColumn?.firstElementChild).toBe(input);
    expect(leftColumn?.children[1]).toBe(disclosure);
    expect(leftColumn?.lastElementChild?.childElementCount).toBe(0);
    expect(preview.className).toContain("md:col-start-2");
    expect(preview.className).toContain("md:row-start-1");
    expect(preview.className).not.toContain("row-end-3");
    expect(disclosure.closest("[aria-label='Pratinjau baca']")).toBeNull();
    expect(disclosure.compareDocumentPosition(input)).toBe(Node.DOCUMENT_POSITION_PRECEDING);
    expect(input.compareDocumentPosition(disclosure)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(preview.querySelector("h2")?.textContent).toBe("Pratinjau baca");

    disclosure.focus();
    fireEvent.click(disclosure);
    expect(screen.getAllByRole("button", { name: "Sesuaikan tampilan" })).toHaveLength(1);
    expect(screen.getAllByRole("region", { name: "Pengaturan manual" })).toHaveLength(1);
    expect(document.querySelectorAll("#pengaturan-tampilan")).toHaveLength(1);
    expect(leftColumn?.children[2]?.firstElementChild?.id).toBe("pengaturan-tampilan");
    expect(disclosure.compareDocumentPosition(document.getElementById("pengaturan-tampilan")!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(document.activeElement).toBe(disclosure);
    expect(screen.getAllByRole("heading", { level: 1, name: "BinarAksara" })).toHaveLength(1);
    expect(container.querySelector("header svg[aria-hidden='true']")).not.toBeNull();
  });

  it("memasang kembali satu panel pada container baru setelah keluar mode fokus", () => {
    render(<Sandbox />);
    const disclosure = screen.getByRole("button", { name: "Sesuaikan tampilan" });
    fireEvent.click(disclosure);
    const oldTarget = document.getElementById("pengaturan-tampilan")?.parentElement;

    fireEvent.click(screen.getByRole("radio", { name: "Kartu" }));
    fireEvent.click(screen.getByRole("button", { name: "Mode fokus" }));
    expect(document.getElementById("pengaturan-tampilan")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Kembali ke tampilan lengkap" }));
    expect(disclosure.getAttribute("aria-expanded")).toBe("true");
    const panels = document.querySelectorAll("#pengaturan-tampilan");
    expect(panels).toHaveLength(1);
    expect(panels[0].isConnected).toBe(true);
    expect(panels[0].parentElement).not.toBe(oldTarget);
    expect(oldTarget?.isConnected).toBe(false);
  });

  it("memindahkan satu panel saat media query mobile dan desktop berubah", async () => {
    let desktop = true;
    let onChange: (() => void) | undefined;
    const media = {
      get matches() { return desktop; },
      addEventListener: (_type: string, listener: () => void) => { onChange = listener; },
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("matchMedia", vi.fn(() => media));
    render(<Sandbox />);
    fireEvent.click(screen.getByRole("button", { name: "Sesuaikan tampilan" }));
    const desktopTarget = document.getElementById("pengaturan-tampilan")?.parentElement;

    desktop = false;
    await act(async () => onChange?.());
    const mobilePanel = document.getElementById("pengaturan-tampilan");
    expect(document.querySelectorAll("#pengaturan-tampilan")).toHaveLength(1);
    expect(mobilePanel?.parentElement).not.toBe(desktopTarget);
    expect(mobilePanel?.parentElement?.className).toContain("empty:hidden");
    expect(screen.getByRole("button", { name: "Sesuaikan tampilan" }).compareDocumentPosition(mobilePanel!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    desktop = true;
    await act(async () => onChange?.());
    expect(document.querySelectorAll("#pengaturan-tampilan")).toHaveLength(1);
    expect(document.getElementById("pengaturan-tampilan")?.parentElement).toBe(desktopTarget);
    vi.unstubAllGlobals();
  });

  it("menerapkan slider spasi kata langsung pada reader", async () => {
    render(<Sandbox />);
    fireEvent.click(screen.getByRole("button", { name: "Sesuaikan tampilan" }));
    fireEvent.change(screen.getByRole("slider", { name: "Spasi kata" }), { target: { value: "0.12" } });
    await vi.waitFor(() => expect(document.documentElement.style.getPropertyValue("--ba-word-spacing")).toBe("0.12em"));
    expect((screen.getByRole("slider", { name: "Spasi kata" }) as HTMLInputElement).value).toBe("0.12");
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
    expect(document.querySelector(".app-screen > header")).toBeNull();
    expect(screen.queryByRole("button", { name: "Sesuaikan tampilan" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Cetak/ })).toBeNull();
    const preview = screen.getByRole("region", { name: "Pratinjau baca" });
    expect(preview.className).not.toContain("md:col-start-2");
    expect(preview.className).not.toContain("md:row-start-1");
    expect(preview.className).not.toContain("md:row-end-3");
    expect(preview.parentElement?.className).toContain("max-w-4xl");
    expect(preview.parentElement?.className).toContain("mx-auto");

    fireEvent.click(screen.getByRole("button", { name: "Kembali ke tampilan lengkap" }));
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Mode fokus" })));
    expect(screen.getByRole("tab", { name: "Materi contoh" })).not.toBeNull();
    expect(screen.getByRole("radio", { name: /^Disleksia/ })).not.toBeNull();
  });
});
