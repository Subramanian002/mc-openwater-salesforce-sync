"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const functions_1 = require("@azure/functions");
const axios_1 = __importDefault(require("axios"));
const jsforce = __importStar(require("jsforce"));
functions_1.app.timer("sfToOpenWaterSyncTimer", {
    schedule: "0 0 * * * *", // every hour
    handler: async (_myTimer, context) => {
        context.log(`⏰ Sync trigger started: ${new Date().toISOString()}`);
        try {
            // 🔐 Connect to Salesforce
            const conn = new jsforce.Connection({ loginUrl: process.env.SF_LOGIN_URL });
            await conn.login(process.env.SF_USERNAME, process.env.SF_PASSWORD + process.env.SF_SECURITY_TOKEN);
            context.log("✅ Connected to Salesforce");
            // 📦 Query single record
            const query = `
        SELECT FirstName, LastName, Email, Salesforce_Status__c, LegacyID__c, Is_Member_In_Good_Standing__c
        FROM Contact
        WHERE Email = '${process.env.targetEmail}'
        LIMIT 1
      `;
            const result = await conn.query(query);
            context.log(`📊 Records returned: ${result.totalSize}`);
            if (!result.records || result.records.length === 0) {
                context.log("⚠️ No records found in Salesforce.");
                return;
            }
            // 🧩 Map Salesforce → OpenWater payload
            const rec = JSON.parse(JSON.stringify(result.records[0]));
            const payload = {
                FirstName: rec.FirstName,
                LastName: rec.LastName,
                Email: rec.Email,
                Status: rec.Salesforce_Status__c,
                LegacyID: rec.LegacyID__c,
                MemberInGoodStanding: rec.Is_Member_In_Good_Standing__c,
            };
            // 🌐 OpenWater API config
            const url = process.env.OPENWATER_API_URL ||
                "https://api.secure-platform.com/v2/Users";
            const headers = {
                "Content-Type": "application/json",
                "X-ClientKey": process.env.OPENWATER_CLIENT_KEY,
                "X-ApiKey": process.env.OPENWATER_API_KEY,
            };
            // 🚀 Send directly (no model wrapper)
            context.log("➡️ Sending to OpenWater:", JSON.stringify(payload, null, 2));
            const response = await axios_1.default.post(url, payload, { headers });
            context.log(`✅ Synced ${payload.FirstName} ${payload.LastName}:`, response.data);
            context.log("✅ Sync completed successfully.");
        }
        catch (err) {
            context.log("❌ Error during Salesforce sync:", err.response?.data || err.message);
        }
    },
});
