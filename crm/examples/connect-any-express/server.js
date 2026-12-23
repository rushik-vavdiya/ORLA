import { app } from "./app.js";
if (!process.env.CRM_API_KEY) { console.error("Set CRM_API_KEY (see .env.example)"); process.exit(1); }
const port = Number(process.env.PORT ?? 4100);
app.listen(port, () => console.log(`Example shop on http://localhost:${port}, sending to ${process.env.CRM_BASE_URL ?? "http://localhost:5100"}`));
