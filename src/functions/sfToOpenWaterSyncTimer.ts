import { app, InvocationContext } from "@azure/functions";
import axios from "axios";
import * as jsforce from "jsforce";

interface OpenWaterModel {
  FirstName?: string;
  LastName?: string;
  Email?: string;
  Status?: string;
  LegacyID?: string;
  MemberInGoodStanding?: boolean;
  [key: string]: any;
}

app.timer("sfToOpenWaterSyncTimer", {
  schedule: "0 0 * * * *", // every hour
  handler: async (_myTimer: any, context: InvocationContext) => {
    context.log(`⏰ Sync trigger started: ${new Date().toISOString()}`);

    try {
      // 🔐 Connect to Salesforce
      const conn = new jsforce.Connection({ loginUrl: process.env.SF_LOGIN_URL });
      await conn.login(
        process.env.SF_USERNAME!,
        process.env.SF_PASSWORD! + process.env.SF_SECURITY_TOKEN!
      );
      context.log("✅ Connected to Salesforce");

      // 📦 Query single record
      const query = `
        SELECT FirstName, LastName, Email, Salesforce_Status__c, LegacyID__c, Is_Member_In_Good_Standing__c
        FROM Contact
        WHERE Email = '${process.env.targetEmail}'
        LIMIT 1
      `;
      const result = await conn.query<OpenWaterModel>(query);
      context.log(`📊 Records returned: ${result.totalSize}`);

      if (!result.records || result.records.length === 0) {
        context.log("⚠️ No records found in Salesforce.");
        return;
      }

      // 🧩 Map Salesforce → OpenWater payload
      const rec = JSON.parse(JSON.stringify(result.records[0]));
      const payload: OpenWaterModel = {
        FirstName: rec.FirstName,
        LastName: rec.LastName,
        Email: rec.Email,
        Status: rec.Salesforce_Status__c,
        LegacyID: rec.LegacyID__c,
        MemberInGoodStanding: rec.Is_Member_In_Good_Standing__c,
      };

      // 🌐 OpenWater API config
      const url =
        process.env.OPENWATER_API_URL ||
        "https://api.secure-platform.com/v2/Users";
      const headers = {
        "Content-Type": "application/json",
        "X-ClientKey": process.env.OPENWATER_CLIENT_KEY!,
        "X-ApiKey": process.env.OPENWATER_API_KEY!,
      };

      // 🚀 Send directly (no model wrapper)
      context.log("➡️ Sending to OpenWater:", JSON.stringify(payload, null, 2));
      const response = await axios.post(url, payload, { headers });
      context.log(`✅ Synced ${payload.FirstName} ${payload.LastName}:`, response.data);

      context.log("✅ Sync completed successfully.");
    } catch (err: any) {
      context.log("❌ Error during Salesforce sync:", err.response?.data || err.message);
    }
  },
});
