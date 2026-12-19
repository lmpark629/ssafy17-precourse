const fs = require("node:fs");
fs.mkdirSync("public/assets", { recursive: true });
for (const file of fs.readdirSync("assets"))
  if (/^[\w-]+\.(png|ttf|txt)$/.test(file))
    fs.copyFileSync("assets/" + file, "public/assets/" + file);

async function addTestLearner(pw) {
  const db = require("./hosted").postgres();
  try {
    await db.transaction(async tx => {
      const id = "ssafy17_student";
      const now = new Date().toISOString();
      const profile = {state:"변경",done:[],marks:[],assigned:now,activated:now,active:true};
      const result = await tx.query("insert into students(id,pw,profile) values($1,$2,$3) on conflict(id) do nothing",[id,pw,JSON.stringify(profile)]);
      if (result.rowCount) await tx.query("insert into audit(actor,action,target) values($1,$2,$3)",["deployment","테스트 계정 등록",id]);
    });
  } finally {
    await db.close();
  }
}
if(process.env.VERCEL_ENV==="production" && process.env.TEST_LEARNER_HASH?.startsWith("$argon2id$")){
  addTestLearner(process.env.TEST_LEARNER_HASH).catch(()=>{console.error("Test account setup failed");process.exitCode=1});
}
