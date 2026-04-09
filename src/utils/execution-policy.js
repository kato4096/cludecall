const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function calculateLeadDays(date, now = new Date()) {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return null;
    }

    const [year, month, day] = date.split("-").map((value) => Number.parseInt(value, 10));
    const targetUtc = Date.UTC(year, month - 1, day);
    const nowUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

    return Math.floor((targetUtc - nowUtc) / DAY_IN_MS);
}

export function evaluateBookingExecutionPolicy({
    policy,
    patientNameKana,
    date,
    testPatientPatterns,
    testMinLeadDays,
    now = new Date(),
}) {
    const leadDays = calculateLeadDays(date, now);

    if (policy === "live") {
        return {
            allowed: true,
            reason: null,
            leadDays,
        };
    }

    const normalizedName = typeof patientNameKana === "string" ? patientNameKana.trim() : "";
    const matchesTestPattern = testPatientPatterns.some(
        (pattern) => pattern.length > 0 && normalizedName.includes(pattern)
    );

    if (!normalizedName) {
        return {
            allowed: false,
            reason: "missing_patient_name",
            leadDays,
        };
    }

    if (leadDays === null) {
        return {
            allowed: false,
            reason: "invalid_date",
            leadDays,
        };
    }

    if (!matchesTestPattern) {
        return {
            allowed: false,
            reason: "non_test_patient",
            leadDays,
        };
    }

    if (leadDays < testMinLeadDays) {
        return {
            allowed: false,
            reason: "insufficient_lead_days",
            leadDays,
        };
    }

    return {
        allowed: true,
        reason: null,
        leadDays,
    };
}
