import { describe, expect, it } from "vitest";
import {
    calculateLeadDays,
    evaluateBookingExecutionPolicy,
} from "../../src/utils/execution-policy.js";

describe("calculateLeadDays", () => {
    it("returns whole-day lead time from a calendar date", () => {
        const leadDays = calculateLeadDays("2026-05-10", new Date("2026-04-01T09:00:00+09:00"));
        expect(leadDays).toBe(39);
    });

    it("returns null for invalid date strings", () => {
        expect(calculateLeadDays("2026/05/10")).toBeNull();
    });
});

describe("evaluateBookingExecutionPolicy", () => {
    const baseArgs = {
        policy: "test_only",
        testPatientPatterns: ["\u4e88\u7d04", "\u30c6\u30b9\u30c8"],
        testMinLeadDays: 30,
        now: new Date("2026-04-01T09:00:00+09:00"),
    };

    it("allows test patients with enough lead time", () => {
        const result = evaluateBookingExecutionPolicy({
            ...baseArgs,
            patientNameKana: "\u4e88\u7d04\u592a\u90ce",
            date: "2026-05-10",
        });

        expect(result.allowed).toBe(true);
        expect(result.reason).toBeNull();
        expect(result.leadDays).toBe(39);
    });

    it("blocks non-test patients under test_only policy", () => {
        const result = evaluateBookingExecutionPolicy({
            ...baseArgs,
            patientNameKana: "\u305f\u306a\u304b\u305f\u308d\u3046",
            date: "2026-05-10",
        });

        expect(result.allowed).toBe(false);
        expect(result.reason).toBe("non_test_patient");
    });

    it("blocks dates that are too close", () => {
        const result = evaluateBookingExecutionPolicy({
            ...baseArgs,
            patientNameKana: "\u30c6\u30b9\u30c8\u60a3\u8005",
            date: "2026-04-20",
        });

        expect(result.allowed).toBe(false);
        expect(result.reason).toBe("insufficient_lead_days");
        expect(result.leadDays).toBe(19);
    });

    it("passes through live policy", () => {
        const result = evaluateBookingExecutionPolicy({
            ...baseArgs,
            policy: "live",
            patientNameKana: "\u305f\u306a\u304b\u305f\u308d\u3046",
            date: "2026-04-02",
        });

        expect(result.allowed).toBe(true);
        expect(result.reason).toBeNull();
    });
});
