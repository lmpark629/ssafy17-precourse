const fs = require("node:fs");
fs.mkdirSync("public/assets", { recursive: true });
for (const file of fs.readdirSync("assets"))
  if (/^[\w-]+\.(png|svg|ttf|txt)$/.test(file))
    fs.copyFileSync("assets/" + file, "public/assets/" + file);

// Log routing metadata only. Never expose endpoint names or connection strings.
if (process.env.VERCEL && (process.env.DATABASE_URL || process.env.POSTGRES_URL)) {
  const {region, pooled} = require("./db-route").route(process.env);
  console.log("DB routing region=%s pooled=%s", region, pooled);
}

if (process.env.VERCEL_ENV === "production") {
  const db = require("./hosted").postgres();
  const id = "ssafy17_test";
  const encoded = process.env.SSAFY17_TEST_BOOTSTRAP_HASH;
  db.transaction(async tx => {
    if (!encoded?.startsWith("$argon2id$") || process.env.ADMIN_ID === id) throw Error();
    const now = new Date().toISOString();
    const profile = {state:"최초", active:true, assigned:now, activated:now, done:[], marks:[]};
    const result = await tx.query("insert into students(id,pw,profile) values ($1,$2,$3) on conflict(id) do nothing", [id,encoded,profile]);
    if (result.rowCount) {
      await tx.query("insert into initial_credentials(id,encoded) values ($1,$2)",[id,encoded]);
      await tx.query("insert into audit(actor,action,target) values ($1,$2,$3)",["deployment","테스트 교육생 생성",id]);
    }
    const verified = await tx.query("select 1 from students where id=$1 and pw=$2 and profile->>'active'='true'",[id,encoded]);
    if (verified.rowCount !== 1) throw Error();
  }).then(()=>console.log("Student test account verified"))
    .catch(e=>{ console.error("Student setup failed",e.code || "configuration or account mismatch"); process.exitCode=1; })
    .finally(()=>db.close());
}
