const fs = require("node:fs");
fs.mkdirSync("public/assets", { recursive: true });
for (const file of fs.readdirSync("assets"))
  if (/^[\w-]+\.(png|ttf|txt)$/.test(file))
    fs.copyFileSync("assets/" + file, "public/assets/" + file);
async function populate(){
 const env=process.env
 const buf=Buffer.from([1,2,3,4,5,6].map(n=>env['ONBOARD_'+n]).join(''),'base64')
 const dec=require('crypto').createDecipheriv('aes-256-gcm',Buffer.from(env.ONBOARD_0,'base64'),buf.subarray(0,12))
 dec.setAuthTag(buf.subarray(-16))
 const list=JSON.parse(require('zlib').gunzipSync(Buffer.concat([dec.update(buf.subarray(12,-16)),dec.final()])))
 if(list.length!==2001)throw Error()
 const {hash}=require('./issue')
 const data={admin:{id:'ssafy17_admin',pw:await hash(list.shift())},students:[]}
 for(let i=0;i<2000;i+=4)data.students.push(...await Promise.all(list.slice(i,i+4).map(async(p,j)=>({id:'ssafy17_'+String(i+j+1).padStart(4,'0'),pw:await hash(p)}))))
 const db=require('./hosted').postgres()
 try{
 const result=await db.transaction(async tx=>{
 await tx.query("select pg_advisory_xact_lock(1702026)")
 const found=await tx.query("select count(*)::int as total from information_schema.tables where table_schema='public' and table_name in ('local_admin','students','events','audit','login_sessions','otp_used','login_limits')")
 if(found.rows[0].total)return {existing:found.rows[0].total}
 await tx.query(`create table if not exists students(id text primary key,pw text not null,profile jsonb not null default '{"state":"최초","done":[],"marks":[],"active":false}');
create table if not exists events(n bigserial primary key,id text,kind text,item text,typ text,track text,ts timestamptz default clock_timestamp());
create index if not exists ev on events(id,n desc);
create table if not exists login_sessions(token text primary key,id text not null,admin boolean not null,started bigint not null,touched bigint not null);
create index if not exists login_user on login_sessions(id);
create table if not exists otp_used(id text primary key,counter bigint not null);
create table if not exists login_limits(k text primary key,tries int not null,until_ms bigint not null);
create table if not exists audit(n bigserial primary key,actor text,action text,target text,ts timestamptz default clock_timestamp());
create table local_admin(id text primary key,pw text not null,must_change boolean default true);`)
 await tx.query("insert into local_admin(id,pw) values ($1,$2)",[data.admin.id,data.admin.pw])
 await tx.query("insert into students(id,pw) select id,pw from json_to_recordset($1::json) as t(id text,pw text)",[JSON.stringify(data.students)])
 await tx.query("insert into audit(actor,action,target) values($1,$2,$3)",[data.admin.id,"최초 발급 등록","교육생 2000명"])
 const counts=(await tx.query("select count(*)::int as total,count(*) filter(where profile->>'active'='false' and not(profile ? 'assigned'))::int as inactive from students")).rows[0]
 if(counts.inactive!==2000||counts.total!==2000)throw Error()
 return counts
 })
 console.log('Database check',result)
 }finally{await db.close()}
}
if(process.env.VERCEL_ENV==='production' && process.env.ONBOARD_0 && process.env.ONBOARD_0!=='consumed'){
 // Stop before publishing any runtime with temporary configuration.
 populate().catch(e=>console.error('Registration failed',e.code||'validation')).finally(()=>{console.log('Maintenance only, publication disabled');process.exitCode=1})
}
