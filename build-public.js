const fs = require("node:fs");
fs.mkdirSync("public/assets", { recursive: true });
for (const file of fs.readdirSync("assets"))
  if (/^[\w-]+\.(png|jpeg|pdf|svg|ttf|txt)$/.test(file))
    fs.copyFileSync("assets/" + file, "public/assets/" + file);

// Log routing metadata only. Never expose endpoint names or connection strings.
if (process.env.VERCEL && (process.env.DATABASE_URL || process.env.POSTGRES_URL)) {
  const {region, pooled} = require("./db-route").route(process.env);
  console.log("DB routing region=%s pooled=%s", region, pooled);
}
