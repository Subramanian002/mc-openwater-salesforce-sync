"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runSalesforceSync = runSalesforceSync;
const functions_1 = require("@azure/functions");
const axios_1 = __importDefault(require("axios"));
async function runSalesforceSync(context) {
    context.log("🔄 Running Salesforce → OpenWater sync...");
    // your sync logic here
}
functions_1.app.http("sfToOpenWaterSyncHttp", {
    methods: ["POST"],
    authLevel: "anonymous",
    route: "sfToOpenWaterSync",
    handler: async (request, context) => {
        context.log("📥 Incoming request...");
        try {
            // 👇 Explicitly type the parsed body
            const body = (await request.json());
            context.log("📦 Parsed body:", JSON.stringify(body, null, 2));
            // Handle both with and without "model" wrapper
            const payload = body.model ? body.model : body;
            // Validate required fields
            if (!payload.FirstName && !payload.firstName) {
                return {
                    status: 400,
                    jsonBody: { error: "Missing required field: FirstName or firstName" },
                };
            }
            const url = process.env.OPENWATER_API_URL ||
                "https://api.secure-platform.com/v2/Users";
            const headers = {
                "Content-Type": "application/json",
                "X-ClientKey": process.env.OPENWATER_CLIENT_KEY,
                "X-ApiKey": process.env.OPENWATER_API_KEY,
            };
            context.log("➡️ Sending to OpenWater:", url);
            context.log("➡️ Payload:", JSON.stringify(payload, null, 2));
            const response = await axios_1.default.post(url, payload, { headers });
            context.log("✅ Success:", response.data);
            return { status: 200, jsonBody: response.data };
        }
        catch (err) {
            context.log("❌ Error:", err.message);
            context.log("🧾 Response data:", err.response?.data);
            return {
                status: err.response?.status || 500,
                jsonBody: err.response?.data || { error: err.message },
            };
        }
    },
});
