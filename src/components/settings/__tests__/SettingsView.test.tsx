import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { importMyData, previewImportMyData } from "@/app/actions/import";
import { describe, expect, it, vi } from "vitest";
import { SettingsView } from "@/components/settings/SettingsView";
import type { AuthUser } from "@/lib/auth";

vi.mock("@/app/actions/auth", () => ({ logout: vi.fn() }));
vi.mock("@/app/actions/account", () => ({ deleteAccount: vi.fn() }));
vi.mock("@/app/actions/analytics", () => ({ exportMyData: vi.fn() }));
vi.mock("@/app/actions/import", () => ({ importMyData: vi.fn(), previewImportMyData: vi.fn() }));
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
    expect(screen.getByRole("link", { name: /Supplements/ })).toHaveAttribute(
      "href",
      "/settings/supplements",
    );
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

  it("previews an import and only applies it after confirming", async () => {
    const summary = {
      musclesCreated: 1,
      gymDaysMerged: 2,
      hitsUpserted: 3,
      sportsAdded: 0,
      sportsSkipped: 1,
      supplementsAdded: 0,
      supplementsSkipped: 0,
      weightsUpserted: 0,
      exercisesUpserted: 0,
      snapshotsUpserted: 0,
    };
    vi.mocked(previewImportMyData).mockResolvedValue({ summary });
    vi.mocked(importMyData).mockResolvedValue({ summary });
    const person = userEvent.setup();
    render(
      <SettingsView user={user} section="data" muscles={[]} customExercises={[]} />,
    );

    const file = new File(['{"version":1}'], "backup.json", { type: "application/json" });
    await person.upload(screen.getByLabelText("Choose JSON export"), file);

    expect(await screen.findByText(/This will merge 2 gym days, 3 muscle hits/)).toBeInTheDocument();
    expect(previewImportMyData).toHaveBeenCalledWith('{"version":1}');
    expect(importMyData).not.toHaveBeenCalled();

    await person.click(screen.getByRole("button", { name: "Apply import" }));
    expect(importMyData).toHaveBeenCalledWith('{"version":1}');
    expect(await screen.findByRole("status")).toHaveTextContent("Imported 2 gym days");
  });

  it("shows profile chips in the user's language", () => {
    render(
      <SettingsView
        user={{ ...user, locale: "es" }}
        section="profile"
        muscles={[]}
        customExercises={[]}
      />,
    );
    expect(screen.getByRole("button", { name: "Hombre" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fuerza" })).toBeInTheDocument();
  });
});
