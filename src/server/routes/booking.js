import { Router } from "express";
import { config } from "../../config.js";
import { ensureLoggedIn, takeErrorScreenshot } from "../../browser/session-manager.js";
import { navigateToDate } from "../../browser/calendar.js";
import { bookAppointment } from "../../browser/booking.js";
import { withTimeout } from "../middleware/error-handler.js";
import { logger } from "../../utils/logger.js";
import { evaluateBookingExecutionPolicy } from "../../utils/execution-policy.js";

const router = Router();

function buildExecutionPolicyMessage(result) {
    if (result.reason === "non_test_patient") {
        return (
            "\u30c6\u30b9\u30c8\u4e88\u7d04\u5c02\u7528\u30dd\u30ea\u30b7\u30fc\u306e\u305f\u3081\u3001" +
            "\u60a3\u8005\u540d\u306b\u30c6\u30b9\u30c8\u7528\u306e\u8b58\u5225\u5b50\u3092\u542b\u3081\u3066\u304f\u3060\u3055\u3044\u3002"
        );
    }

    if (result.reason === "insufficient_lead_days") {
        return (
            `\u30c6\u30b9\u30c8\u4e88\u7d04\u5c02\u7528\u30dd\u30ea\u30b7\u30fc\u306e\u305f\u3081\u3001` +
            `${config.appointmentTestMinLeadDays}\u65e5\u4ee5\u4e0a\u5148\u306e\u65e5\u4ed8\u3067\u5b9f\u884c\u3057\u3066\u304f\u3060\u3055\u3044\u3002`
        );
    }

    if (result.reason === "invalid_date") {
        return "\u4e88\u7d04\u65e5\u306f YYYY-MM-DD \u5f62\u5f0f\u3067\u6307\u5b9a\u3057\u3066\u304f\u3060\u3055\u3044\u3002";
    }

    return "\u30c6\u30b9\u30c8\u4e88\u7d04\u5c02\u7528\u30dd\u30ea\u30b7\u30fc\u306b\u3088\u308a\u5b9f\u884c\u3092\u505c\u6b62\u3057\u307e\u3057\u305f\u3002";
}

router.post(
    "/",
    withTimeout(async (req, res) => {
        const {
            patient_name_kana,
            phone_number,
            date,
            tc_start_time,
            tc_unit,
            treatment_start_time,
            treatment_unit,
        } = req.body;

        const missing = [];
        if (!patient_name_kana) missing.push("patient_name_kana");
        if (!date) missing.push("date");
        if (!tc_start_time) missing.push("tc_start_time");
        if (!tc_unit) missing.push("tc_unit");
        if (!treatment_start_time) missing.push("treatment_start_time");
        if (!treatment_unit) missing.push("treatment_unit");

        if (missing.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Missing required parameters: ${missing.join(", ")}`,
            });
        }

        const policyResult = evaluateBookingExecutionPolicy({
            policy: config.appointmentExecutionPolicy,
            patientNameKana: patient_name_kana,
            date,
            testPatientPatterns: config.appointmentTestPatientPatterns,
            testMinLeadDays: config.appointmentTestMinLeadDays,
        });

        if (!policyResult.allowed) {
            logger.warn(
                `Booking blocked by execution policy: ${policyResult.reason} (${patient_name_kana}, ${date})`
            );
            return res.status(403).json({
                success: false,
                message: buildExecutionPolicyMessage(policyResult),
                tc_orphaned: false,
                execution_policy: config.appointmentExecutionPolicy,
                policy_reason: policyResult.reason,
                lead_days: policyResult.leadDays,
            });
        }

        try {
            const page = await ensureLoggedIn();

            await navigateToDate(page, date);

            const result = await bookAppointment(page, {
                patient_name_kana,
                phone_number: phone_number || "",
                tc_start_time,
                tc_unit,
                treatment_start_time,
                treatment_unit,
            });

            logger.info(`Booking result: ${result.success ? "success" : "failed"}`);
            return res.json({
                ...result,
                execution_policy: config.appointmentExecutionPolicy,
            });
        } catch (error) {
            logger.error("Booking route failed:", error.message);
            await takeErrorScreenshot("booking-error");
            return res.json({
                success: false,
                message:
                    "\u4e88\u7d04\u767b\u9332\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u5f8c\u307b\u3069\u30b9\u30bf\u30c3\u30d5\u304b\u3089\u3054\u9023\u7d61\u3044\u305f\u3057\u307e\u3059\u3002",
                tc_orphaned: false,
                execution_policy: config.appointmentExecutionPolicy,
            });
        }
    }, 45000)
);

export default router;
