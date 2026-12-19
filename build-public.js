const fs = require("node:fs");
fs.mkdirSync("public/assets", { recursive: true });
for (const file of fs.readdirSync("assets"))
  if (/^[\w-]+\.(png|ttf|txt)$/.test(file))
    fs.copyFileSync("assets/" + file, "public/assets/" + file);

async function enableCohort(){
 const db=require("./hosted").postgres();
 try{
 await db.transaction(async tx=>{
 await tx.query("select pg_advisory_xact_lock(1702026)");
 const marker="17기 기본 활성 전환";
 if((await tx.query("select 1 from audit where actor='deployment' and action=$1",[marker])).rowCount)return;
 const result=await tx.query(`update students set profile=(profile-'assigned'-'until') || jsonb_build_object('active',true,'activated',$1::text)
 where id in (select 'ssafy17_'||lpad(i::text,4,'0') from generate_series(1,2000) i)
 and profile->>'state'='최초' and profile->>'active'='false' and not (profile ? 'first') and not (profile ? 'activated') and coalesce(profile->>'stopped','false')='false'`,[new Date().toISOString()]);
 if(result.rowCount!==2000)throw Error("Unexpected account state");
 await tx.query(`alter table students alter column profile set default '{"state":"최초","done":[],"marks":[],"active":true}'::jsonb`);
 await tx.query("insert into audit(actor,action,target) values('deployment',$1,'ssafy17_0001 ~ ssafy17_2000')",[marker]);
 });
 }finally{await db.close()}
}
if(process.env.VERCEL_ENV==="production")enableCohort().catch(()=>{console.error("Cohort activation rolled back or unavailable");process.exitCode=1});
