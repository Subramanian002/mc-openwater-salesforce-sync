import { app, InvocationContext, HttpRequest } from "@azure/functions";
import axios from "axios";

export async function runSalesforceSync(context: InvocationContext): Promise<void> {
  context.log("🔄 Running Salesforce → OpenWater sync...");
  // your sync logic here
}


interface OpenWaterModel {
  FirstName?: string;
  LastName?: string;
  Email?: string;
  Status?: string;
  LegacyID?: string;
  MemberInGoodStanding?: boolean;
  [key: string]: any;
}

interface OpenWaterRequest {
  model?: OpenWaterModel;
  [key: string]: any;
}

app.http("sfToOpenWaterSyncHttp", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "sfToOpenWaterSync",
  handler: async (request: HttpRequest, context: InvocationContext) => {
    context.log("📥 Incoming request...");

    try {
      // 👇 Explicitly type the parsed body
      const body = (await request.json()) as OpenWaterRequest;
      context.log("📦 Parsed body:", JSON.stringify(body, null, 2));

      // Handle both with and without "model" wrapper
      const payload: OpenWaterModel = body.model ? body.model : (body as OpenWaterModel);

      // Validate required fields
      if (!payload.FirstName && !payload.firstName) {
        return {
          status: 400,
          jsonBody: { error: "Missing required field: FirstName or firstName" },
        };
      }

      const url =
        process.env.OPENWATER_API_URL ||
        "https://api.secure-platform.com/v2/Users";

      const headers = {
        "Content-Type": "application/json",
        "X-ClientKey": process.env.OPENWATER_CLIENT_KEY!,
        "X-ApiKey": process.env.OPENWATER_API_KEY!,
      };

      context.log("➡️ Sending to OpenWater:", url);
      context.log("➡️ Payload:", JSON.stringify(payload, null, 2));

      const response = await axios.post(url, payload, { headers });

      context.log("✅ Success:", response.data);

      return { status: 200, jsonBody: response.data };
    } catch (err: any) {
      context.log("❌ Error:", err.message);
      context.log("🧾 Response data:", err.response?.data);

      return {
        status: err.response?.status || 500,
        jsonBody: err.response?.data || { error: err.message },
      };
    }
  },
});
