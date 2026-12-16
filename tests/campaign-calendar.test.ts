import { describe, expect, test } from "bun:test";

import { dayKey, monthOf, shift, weeksOf } from "../cms/src/lib/calendar";

describe("campaign calendar", () => {
  test("weeks start on Monday and cover the whole month", () => {
    const weeks = weeksOf(2026, 12);
    expect(weeks[0][0]).toBe("2026-11-30"); // 1 Dec 2026 is a Tuesday
    expect(weeks.at(-1)!.at(-1)).toBe("2027-01-03");
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks.flat()).toContain("2026-12-31");
  });

  test("a month that starts on Monday has no days before it", () => {
    expect(weeksOf(2026, 6)[0][0]).toBe("2026-06-01");
  });

  test("days are Swedish days", () => {
    expect(dayKey(new Date("2026-12-16T23:30:00Z"))).toBe("2026-12-17");
    expect(dayKey(new Date("2026-07-01T21:59:00Z"))).toBe("2026-07-01");
  });

  test("month from the address, else this month", () => {
    expect(monthOf("2027-02")).toEqual({ year: 2027, month: 2 });
    expect(monthOf("2027-13", new Date("2026-12-16T12:00:00Z"))).toEqual({ year: 2026, month: 12 });
    expect(monthOf(undefined, new Date("2026-12-31T23:30:00Z"))).toEqual({ year: 2027, month: 1 });
  });

  test("stepping months crosses years", () => {
    expect(shift({ year: 2026, month: 12 }, 1)).toBe("2027-01");
    expect(shift({ year: 2027, month: 1 }, -1)).toBe("2026-12");
  });
});
