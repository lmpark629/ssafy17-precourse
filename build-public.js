const fs = require("node:fs");
fs.mkdirSync("public/assets", { recursive: true });
for (const file of fs.readdirSync("assets"))
  if (/^[\w-]+\.(png|ttf|txt)$/.test(file))
    fs.copyFileSync("assets/" + file, "public/assets/" + file);
