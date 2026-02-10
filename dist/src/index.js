"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.helloAzure = helloAzure;
// src/index.ts
const functions_1 = require("@azure/functions");
// Import both manual and timer functions so they’re registered
require("./functions/sfToOpenWaterSyncTimer");
require("./functions/sfToOpenWaterSync"); // if you have this file for manual sync
// Optional: simple hello endpoint to confirm host is running
async function helloAzure(req, context) {
    context.log(`✅ Azure Function Host is running`);
    return { body: "Azure Function Host is live 🚀" };
}
functions_1.app.http("helloAzure", {
    methods: ["GET"],
    authLevel: "anonymous",
    handler: helloAzure,
});
