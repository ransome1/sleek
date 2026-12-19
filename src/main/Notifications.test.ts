import { expect, beforeEach, describe, it, vi } from "vitest";
import crypto from "crypto";
import { Notification } from "electron";
import { NotificationsStore } from "./Stores";
import {
  MustNotify,
  CreateTitle,
  SuppressNotification,
  CountBadge,
  HandleNotification,
  GetToday,
  ShowNotification,
} from "./Notifications";

const today = GetToday();
const tomorrow = today.plus({ days: 1 });
const inOneWeek = today.plus({ weeks: 1 });
const lastWeek = today.minus({ weeks: 1 });
const inFourDays = today.plus({ days: 4 });
const thresholdDay = today.plus({ days: 5 }); // mirrors the notificationThreshold mock value

const mocks = vi.hoisted(() => ({ notificationsAllowed: true }));

vi.mock("./Stores", () => {
  return {
    SettingsStore: {
      get: vi.fn((key) => {
        if (key === "notificationThreshold") {
          return 5;
        }
        if (key === "notificationsAllowed") {
          return mocks.notificationsAllowed;
        }
        return undefined;
      }),
    },
    FiltersStore: {
      get: vi.fn((key) => {
        if (key === "search") {
          return [
            {
              label: `due: > ${today.toISODate()} && due: < ${inFourDays.toISODate()}`,
              suppress: true,
            },
          ];
        }
        return null;
      }),
    },
    NotificationsStore: {
      get: vi.fn(() => [
        "80ec2a9b5c90483a077107a7c67b97859c3201f3551aef3e752bfa03f8eb3e6b",
        "d501a7388cde39b1ce79c3457228188b51696a8a8f578147ce83b89ee1d9b15f",
      ]),
      set: vi.fn(),
    },
  };
});

vi.mock("./index.js", () => {
  return {
    mainWindow: {
      webContents: {
        send: vi.fn(),
      },
    },
  };
});

vi.mock("./Shared", () => {
  return {
    userDataDirectory: "/mock/user/data",
    lineBreakPlaceholder: String.fromCharCode(16),
    HandleError: vi.fn(),
  };
});

vi.mock("electron", () => {
  return {
    Notification: Object.assign(
      vi.fn(function () {
        const handlers: Record<string, (() => void)[]> = {};
        return {
          show: vi.fn(),
          on: vi.fn((event: string, handler: () => void) => {
            (handlers[event] ||= []).push(handler);
          }),
          // test helper: fires every handler registered for the event
          emit: (event: string) => (handlers[event] || []).forEach((h) => h()),
        };
      }),
      { isSupported: vi.fn(() => true) },
    ),
    app: {
      getPath: vi.fn().mockReturnValue(""),
    },
  };
});

vi.mock("./i18n", () => {
  return {
    default: {
      t: vi.fn(function (k: string, ops: { count: number; spent: number }) {
        switch (k) {
          case "notification.dueToday":
            return `Due today`;
          case "notification.dueTomorrow":
            return `Due tomorrow`;
          case "notification.dueInDays":
            return `Due in ${ops.count} days`;
          default:
            return k;
        }
      }),
    },
  };
});

describe("MustNotify", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("Successful if date is today", () => {
    expect(MustNotify(today, thresholdDay)).toBe(true);
  });

  it("Successful if date is yesterday (overdue)", () => {
    expect(MustNotify(today.minus({ days: 1 }), thresholdDay)).toBe(true);
  });

  it("Successful if date is on the last day inside the threshold window (day 4)", () => {
    expect(MustNotify(today.plus({ days: 4 }), thresholdDay)).toBe(true);
  });

  it("Fails if date is exactly on the threshold boundary (day 5)", () => {
    expect(MustNotify(today.plus({ days: 5 }), thresholdDay)).toBe(false);
  });

  it("Fails if date is next week", () => {
    expect(MustNotify(inOneWeek, thresholdDay)).toBe(false);
  });
});

describe("CreateTitle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("`Due today` if due date is today", () => {
    expect(CreateTitle(today, today)).toBe("Due today");
  });
  it("`Due tomorrow` if due date is tomorrow", () => {
    expect(CreateTitle(tomorrow, today)).toBe("Due tomorrow");
  });
  it("`Due in 7 days` if due date is in 7 days from today", () => {
    expect(CreateTitle(inOneWeek, today)).toBe("Due in 7 days");
  });
  it("`Due in 4 days` if due date is in 4 days from today", () => {
    expect(CreateTitle(inFourDays, today)).toBe("Due in 4 days");
  });

  it("Empty string if due date is in the past", () => {
    expect(CreateTitle(lastWeek, today)).toBe("");
  });
});

describe("SuppressNotification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("Suppressed when hash is found in hash list", () => {
    expect(
      SuppressNotification(
        today,
        "",
        "d501a7388cde39b1ce79c3457228188b51696a8a8f578147ce83b89ee1d9b15f",
        today,
        thresholdDay,
      ),
    ).toBe(true);
  });
  it("Not suppressed when hash is not found in hash list", () => {
    expect(
      SuppressNotification(
        today,
        "",
        "21e121097b76efe0af72eb9a050efb20f2b8415c726378edabdc60f131720a16",
        today,
        thresholdDay,
      ),
    ).toBe(false);
  });
  it("Not suppressed when due date is between today and threshold date", () => {
    expect(SuppressNotification(inFourDays, "", "", today, thresholdDay)).toBe(
      false,
    );
  });
  it("Suppressed when due date is after threshold date", () => {
    expect(SuppressNotification(inOneWeek, "", "", today, thresholdDay)).toBe(
      true,
    );
  });
  it("Suppressed when due date is in last week", () => {
    expect(SuppressNotification(lastWeek, "", "", today, thresholdDay)).toBe(
      true,
    );
  });
  it("Suppressed by search filter when due date is matched", () => {
    expect(
      SuppressNotification(
        tomorrow,
        `due:${tomorrow.toISODate()}`,
        "",
        today,
        thresholdDay,
      ),
    ).toBe(true);
  });
  it("Not suppressed by search filter when due date is not matched", () => {
    expect(
      SuppressNotification(
        inFourDays,
        `due:${inFourDays.toISODate()}`,
        "",
        today,
        thresholdDay,
      ),
    ).toBe(false);
  });
});

describe("CountBadge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Increments badge count when due date is within threshold window", () => {
    const badge = { count: 0 };
    CountBadge(today, badge, thresholdDay);
    expect(badge.count).toBe(1);
  });

  it("Increments badge count when due date is overdue (yesterday)", () => {
    const badge = { count: 0 };
    CountBadge(today.minus({ days: 1 }), badge, thresholdDay);
    expect(badge.count).toBe(1);
  });

  it("Does not increment badge count when due date is at or beyond threshold (day 5)", () => {
    const badge = { count: 0 };
    CountBadge(today.plus({ days: 5 }), badge, thresholdDay);
    expect(badge.count).toBe(0);
  });

  it("Does not increment badge count when due date is next week", () => {
    const badge = { count: 0 };
    CountBadge(inOneWeek, badge, thresholdDay);
    expect(badge.count).toBe(0);
  });

  it("Accumulates correctly across multiple calls", () => {
    const badge = { count: 0 };
    CountBadge(today, badge, thresholdDay);
    CountBadge(today.plus({ days: 2 }), badge, thresholdDay);
    CountBadge(inOneWeek, badge, thresholdDay);
    expect(badge.count).toBe(2);
  });
});

describe("HandleNotification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Fires notification and persists hash when due date is today and not previously notified", () => {
    const badge = { count: 0 };
    const uniqueBody = "unique-body-never-seen-before-xyz";
    HandleNotification(today.toISODate()!, uniqueBody, badge);

    expect(badge.count).toBe(1);
    expect(Notification).toHaveBeenCalledWith(
      expect.objectContaining({ body: uniqueBody }),
    );
  });

  it("Does not fire notification but increments badge when due date is in the past", () => {
    const badge = { count: 0 };
    HandleNotification(
      lastWeek.toISODate()!,
      `due:${lastWeek.toISODate()!}`,
      badge,
    );

    expect(badge.count).toBe(1);
    expect(Notification).not.toHaveBeenCalled();
  });

  it("Does not fire notification and does not increment badge when due date is next week", () => {
    const badge = { count: 0 };
    HandleNotification(
      inOneWeek.toISODate()!,
      `due:${inOneWeek.toISODate()!}`,
      badge,
    );

    expect(badge.count).toBe(0);
    expect(Notification).not.toHaveBeenCalled();
  });

  it("Does not fire notification and does not increment badge when due date is not set", () => {
    const badge = { count: 0 };
    HandleNotification(
      null as unknown as string,
      `due:${inOneWeek.toISODate()!}`,
      badge,
    );

    expect(badge.count).toBe(0);
    expect(Notification).not.toHaveBeenCalled();
  });

  it("Does not fire notification and does not increment badge when body is empty", () => {
    const badge = { count: 0 };
    HandleNotification(today.toISODate()!, "", badge);

    expect(badge.count).toBe(0);
    expect(Notification).not.toHaveBeenCalled();
  });

  it("Does not fire notification but still increments badge when hash was already notified", () => {
    const badge = { count: 0 };
    // Find a body whose SHA-256 matches one of the hashes pre-seeded in the NotificationsStore mock
    const seededHash =
      "d501a7388cde39b1ce79c3457228188b51696a8a8f578147ce83b89ee1d9b15f";
    // Produce a body by brute-forcing is impractical; instead we spy on crypto to return the seeded hash
    vi.spyOn(crypto, "createHash").mockReturnValueOnce({
      update: () => ({ digest: () => seededHash }),
    } as unknown as ReturnType<typeof crypto.createHash>);
    HandleNotification(today.toISODate()!, "some body", badge);

    expect(badge.count).toBe(1);
    expect(Notification).not.toHaveBeenCalled();
  });

  it("should remove the saved hash when the notification emits failed", () => {
    const body = "failed-body-never-seen-before-xyz";
    const hash = crypto.createHash("sha256").update(body).digest("hex");
    HandleNotification(today.toISODate()!, body, { count: 0 });

    const savedWithHash = vi.mocked(NotificationsStore.set).mock.calls[0][1];
    expect(savedWithHash).toContain(hash);

    vi.mocked(NotificationsStore.set).mockClear();
    vi.mocked(NotificationsStore.get).mockReturnValueOnce(savedWithHash);
    const instance = vi.mocked(Notification).mock.results[0].value;
    instance.emit("failed");

    expect(NotificationsStore.set).toHaveBeenCalledTimes(1);
    const savedAfterFailed = vi.mocked(NotificationsStore.set).mock
      .calls[0][1] as string[];
    expect(savedAfterFailed).not.toContain(hash);
  });

  it("should keep the saved hash when the notification only shows", () => {
    const body = "shown-body-never-seen-before-xyz";
    const hash = crypto.createHash("sha256").update(body).digest("hex");
    HandleNotification(today.toISODate()!, body, { count: 0 });

    const instance = vi.mocked(Notification).mock.results[0].value;
    expect(instance.show).toHaveBeenCalledTimes(1);
    expect(NotificationsStore.set).toHaveBeenCalledTimes(1);
    expect(vi.mocked(NotificationsStore.set).mock.calls[0][1]).toContain(hash);
  });
});

describe("ShowNotification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create a notification with the given title and body and show it once", () => {
    ShowNotification("A title", "A body");

    expect(Notification).toHaveBeenCalledTimes(1);
    expect(Notification).toHaveBeenCalledWith({
      title: "A title",
      body: "A body",
      silent: false,
    });
    const instance = vi.mocked(Notification).mock.results[0].value;
    expect(instance.show).toHaveBeenCalledTimes(1);
  });

  it("should not attach a failed listener when no callback is given", () => {
    ShowNotification("A title", "A body");

    const instance = vi.mocked(Notification).mock.results[0].value;
    expect(instance.on).not.toHaveBeenCalled();
    expect(instance.show).toHaveBeenCalledTimes(1);
  });

  it("should attach the failed listener before show when a callback is given", () => {
    const onFailed = vi.fn();
    ShowNotification("A title", "A body", onFailed);

    const instance = vi.mocked(Notification).mock.results[0].value;
    expect(instance.on).toHaveBeenCalledWith("failed", expect.any(Function));
    expect(instance.on.mock.invocationCallOrder[0]).toBeLessThan(
      instance.show.mock.invocationCallOrder[0],
    );
    instance.emit("failed");
    expect(onFailed).toHaveBeenCalledTimes(1);
  });
});
