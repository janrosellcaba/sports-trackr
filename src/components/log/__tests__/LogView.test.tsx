import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LogView } from "@/components/log/LogView";
import type { GymSessionPayload } from "@/types/trackr";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/actions/gym", () => ({
  deleteGymSession: vi.fn(),
}));

vi.mock("@/app/actions/sports", () => ({
  deleteSport: vi.fn(),
}));

vi.mock("@/app/actions/supplements", () => ({
  deleteSupplement: vi.fn(),
}));

function gym(date: string): GymSessionPayload {
  return {
    id: `gym-${date}`,
    date,
    notes: null,
    hitCount: 1,
    totalLoad: 4,
    hits: [
      {
        id: `hit-${date}`,
        muscleId: "chest",
        muscleName: "Chest",
        intensity: 4,
      },
    ],
  };
}

describe("LogView trainer copy", () => {
  it("copies gym, sport, supplements, and weight for the selected range", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator.clipboard, "writeText").mockImplementation(writeText);

    render(
      <LogView
        today="2026-10-06"
        since="2026-07-08"
        hasOlder={false}
        gymSessions={[gym("2026-10-06"), gym("2026-08-01")]}
        sports={[
          {
            id: "run",
            date: "2026-10-06",
            type: "RUNNING",
            durationMinutes: 32,
            distanceKm: 5,
            distanceMeters: null,
            pace: "5:30",
            effort: "EASY",
            notes: null,
          },
        ]}
        supplements={[{ id: "creatine", name: "Creatine", dose: "5 g", date: "2026-10-06" }]}
        bodyWeights={[{ id: "w", date: "2026-10-06", weightKg: 82.5 }]}
        muscles={[]}
      />,
    );

    expect(screen.queryByRole("menu", { name: "Copy range" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy JSON" }));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "30 days",
      "90 days",
    ]);
    await user.click(screen.getByRole("menuitem", { name: "90 days" }));
    const quarter = JSON.parse(writeText.mock.calls[0][0] as string) as {
      range: string;
      days: Array<{ date: string }>;
    };
    expect(quarter.range).toBe("last 90 days");
    expect(quarter.days.map((day) => day.date)).toEqual(["2026-08-01", "2026-10-06"]);
    expect(writeText.mock.calls[0][0]).toContain('"name": "Chest"');
    expect(writeText.mock.calls[0][0]).toContain('"sport": "Running"');
    expect(writeText.mock.calls[0][0]).toContain('"name": "Creatine"');
    expect(writeText.mock.calls[0][0]).toContain('"weightKg": 82.5');

    await user.click(screen.getByRole("button", { name: "Copy JSON" }));
    await user.click(screen.getByRole("menuitem", { name: "30 days" }));
    const month = JSON.parse(writeText.mock.calls[1][0] as string) as {
      range: string;
      days: Array<{ date: string }>;
    };
    expect(month.range).toBe("last 30 days");
    expect(month.days.map((day) => day.date)).toEqual(["2026-10-06"]);
  });

  it("copies a coach prompt with the JSON embedded", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator.clipboard, "writeText").mockImplementation(writeText);

    render(
      <LogView
        today="2026-10-06"
        since="2026-07-08"
        hasOlder={false}
        gymSessions={[gym("2026-10-06"), gym("2026-08-01")]}
        sports={[]}
        supplements={[]}
        bodyWeights={[]}
        muscles={[]}
        profile={{
          heightCm: 180,
          sex: "male",
          birthYear: 1990,
          goal: "strength",
          experience: null,
          profileNotes: "Left knee",
        }}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Copy AI prompt" }));
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
    await user.click(screen.getByRole("menuitem", { name: /Train today/ }));
    const today = writeText.mock.calls[0][0] as string;
    expect(today).toContain("DECIDE WHAT I SHOULD DO TODAY");
    expect(today).toContain('"range": "last 90 days"');
    expect(today).toContain("2026-08-01");
    expect(today).toContain("- Height: 180 cm");
    expect(today).toContain("Left knee");

    await user.click(screen.getByRole("button", { name: "Copy AI prompt" }));
    await user.click(screen.getByRole("menuitem", { name: /Analyze/ }));
    const analyze = writeText.mock.calls[1][0] as string;
    expect(analyze).toContain("FULL TRAINING ANALYSIS");
    expect(analyze).toContain("- Main goal: Strength");
  });
});
