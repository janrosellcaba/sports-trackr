import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppearanceView } from "@/components/settings/AppearanceView";

vi.mock("@/components/theme/ThemeProvider", () => ({
  useAccentTheme: () => ({
    theme: {
      id: "volt",
      name: "Volt Nitro",
      primary: "#84cc16",
      glow: "rgba(132, 204, 22, 0.38)",
    },
    setTheme: vi.fn(),
    colorMode: "dark",
    setColorMode: vi.fn(),
    saveError: null,
  }),
}));

vi.mock("@/app/actions/onboarding", () => ({
  saveOnboardingLocale: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

describe("AppearanceView", () => {
  it("offers mode, accent, and language when locale is passed", () => {
    render(<AppearanceView locale="en" />);

    expect(screen.getByRole("group", { name: "Color mode" })).toBeInTheDocument();
    expect(screen.getByRole("listbox", { name: "Accent" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Weight unit" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Distance unit" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Kilograms")).not.toBeInTheDocument();
    expect(screen.queryByText("Pounds")).not.toBeInTheDocument();
    expect(screen.queryByText("Miles")).not.toBeInTheDocument();
  });
});
