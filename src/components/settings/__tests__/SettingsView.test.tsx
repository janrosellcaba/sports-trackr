import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SettingsView } from "@/components/settings/SettingsView";
import type { AuthUser } from "@/lib/auth";

vi.mock("@/app/actions/auth", () => ({ logout: vi.fn() }));
vi.mock("@/app/actions/account", () => ({ deleteAccount: vi.fn() }));
vi.mock("@/app/actions/analytics", () => ({ exportMyData: vi.fn() }));
vi.mock("@/app/actions/import", () => ({ importMyData: vi.fn() }));
vi.mock("@/app/actions/contact", () => ({ sendSupportMessage: vi.fn() }));
vi.mock("@/app/actions/onboarding", () => ({
  saveOnboardingLocale: vi.fn(),
  completeOnboarding: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/components/onboarding/TourProvider", () => ({
  useTour: () => ({ openTour: vi.fn() }),
}));

const user: AuthUser = {
  id: "u1",
  username: "alex",
  role: "USER",
  accentTheme: "volt",
  colorMode: "dark",
  massUnit: "kg",
  distanceUnit: "km",
  locale: "en",
  onboardingCompleted: true,
  heightCm: null,
  sex: null,
  birthYear: null,
  goal: null,
  experience: null,
  profileNotes: null,
};

describe("SettingsView", () => {
  it("groups settings and exposes language, support, tour, and log out", () => {
    render(
      <SettingsView
        user={user}
        section="menu"
        muscles={[]}
        customExercises={[]}
      />,
    );

    expect(screen.getByText("Catalog")).toBeInTheDocument();
    expect(screen.getByText("You")).toBeInTheDocument();
    expect(screen.getByText("App")).toBeInTheDocument();
    expect(screen.getByText("Session")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Support/ })).toHaveAttribute(
      "href",
      "/settings/support",
    );
    expect(screen.getByRole("button", { name: /App tour/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });

  it("shows admin for jan", () => {
    render(
      <SettingsView
        user={{ ...user, username: "jan" }}
        section="menu"
        muscles={[]}
        customExercises={[]}
      />,
    );

    expect(screen.getByRole("button", { name: /Admin/ })).toBeInTheDocument();
  });
});
