const fs = require("node:fs");
fs.mkdirSync("public/assets", { recursive: true });
for (const file of fs.readdirSync("assets"))
  if (/^[\w-]+\.(png|ttf|txt)$/.test(file))
    fs.copyFileSync("assets/" + file, "public/assets/" + file);

async function changeLearnerPassword(){
  const db = require("./hosted").postgres();
  const id = "ssafy17_student";
  try {
    await db.transaction(async tx=>{
      const pw=process.env.TEST_LEARNER_HASH;
      if(!pw?.startsWith("$argon2id$"))throw Error();
      const row = await tx.query("update students set pw=$1,profile=jsonb_set(profile,'{changed}',to_jsonb(now())) where id=$2 and profile->>'state'='변경' returning id",[pw,id]);
      if(row.rowCount!==1)throw Error();
      await tx.query("delete from login_sessions where id=$1 and not admin",[id]);
      await tx.query("insert into audit(actor,action,target) values('deployment','테스트 비밀번호 변경',$1)",[id]);
      const limits=await tx.query("select coalesce(max(until_ms),0) as expiry from login_limits where tries>=10 and until_ms>$1",[Date.now()]);
      console.log("Latest active cooldown (UTC)",new Date(Number(limits.rows[0].expiry)).toISOString());
    });
  } finally {await db.close()}
}
if(process.env.VERCEL_ENV==="production")changeLearnerPassword().catch(()=>{console.error("Test password update failed");process.exitCode=1});
