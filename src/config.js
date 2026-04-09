import dotenv from "dotenv";

dotenv.config();

function readEnv(name) {
    const value = process.env[name]?.trim();
    return value ? value : null;
}

function readIntegerEnv(name, fallback) {
    const value = readEnv(name);
    if (!value) {
        return fallback;
    }

    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
        throw new Error(`${name} must be a non-negative integer.`);
    }

    return parsed;
}

function readStringArrayEnv(name, fallback) {
    const value = readEnv(name);
    if (!value) {
        return fallback;
    }

    const items = value
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);

    return items.length > 0 ? items : fallback;
}

export const config = {
    retellApiKey: process.env.RETELL_API_KEY,

    clinicName: "\u3048\u307f\u306f\u7dcf\u5408\u6b6f\u79d1",
    clinicPhone: "06-4256-5871",

    businessHours:
        "\u6708\u301c\u571f 9:30\u301c18:00\uff08\u65e5\u30fb\u795d\u4f11\u8a3a\uff09",
    businessStart: "09:30",
    businessEnd: "18:00",
    slotInterval: 15,

    voiceId: "openai-Alloy",
    language: "ja-JP",
    modelChoice: "gpt-4o-mini",

    apotoolEmail: process.env.APOTOOL_EMAIL,
    apotoolPassword: process.env.APOTOOL_PASSWORD,
    apotoolLoginUrl: "https://user.stransa.co.jp/login",
    apotoolClinicName:
        "\u3048\u307f\u306f\u7dcf\u5408\u6b6f\u79d1 \u5927\u962a\u6885\u7530\u9662",

    serverPort: Number.parseInt(process.env.SERVER_PORT || "3000", 10),
    serverBaseUrl: process.env.SERVER_BASE_URL || "http://localhost:3000",

    appointmentExecutionPolicy: readEnv("APPOINTMENT_EXECUTION_POLICY") || "test_only",
    appointmentTestPatientPatterns: readStringArrayEnv(
        "APPOINTMENT_TEST_PATIENT_PATTERNS",
        ["\u4e88\u7d04", "\u30c6\u30b9\u30c8"]
    ),
    appointmentTestMinLeadDays: readIntegerEnv("APPOINTMENT_TEST_MIN_LEAD_DAYS", 30),
};

if (!config.retellApiKey && process.argv[1]?.includes("deploy")) {
    console.error("Error: RETELL_API_KEY must be set in .env before deploy.");
    console.error("Copy .env.example to .env and fill the API key.");
    process.exit(1);
}

if (!config.apotoolEmail || !config.apotoolPassword) {
    if (process.argv[1]?.includes("server")) {
        console.error("Error: APOTOOL_EMAIL / APOTOOL_PASSWORD must be set in .env.");
        process.exit(1);
    }
}
