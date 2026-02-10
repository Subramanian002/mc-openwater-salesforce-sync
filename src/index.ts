// src/index.ts
import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";

// Import both manual and timer functions so they’re registered
import "./functions/sfToOpenWaterSyncTimer";
import "./functions/sfToOpenWaterSync"; // if you have this file for manual sync

// Optional: simple hello endpoint to confirm host is running
export async function helloAzure(req: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  context.log(`✅ Azure Function Host is running`);
  return { body: "Azure Function Host is live 🚀" };
}

app.http("helloAzure", {
  methods: ["GET"],
  authLevel: "anonymous",
  handler: helloAzure,
});
