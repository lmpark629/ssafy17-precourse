const fs = require("node:fs"),
  path = require("node:path");
const { Secret } = require("otpauth");
const { Workbook } = require("exceljs");
const { hash } = require("./issue");
async function read(folder, name, count) {
  const book = new Workbook();
  const file = path.join(folder, "SSAFY17-" + name + ".xlsx");
  if (fs.statSync(file).size > 2000000) throw Error("파일 크기를 확인하세요.");
  await book.xlsx.readFile(file);
  if (book.worksheets.length !== 1 || book.worksheets[0].rowCount !== count + 1)
    throw Error("발급 파일 행 수가 맞지 않습니다.");
  return book.worksheets[0].getSheetValues().slice(2);
}
async function initialize(db, folder) {
  await db.exec(
    "create table if not exists local_admin(id text primary key,pw text not null,must_change boolean default true)",
  );
  const existing = (await db.query("select * from local_admin")).rows[0];
  if (existing) return existing;
  if (!folder)
    throw Error("최초 실행 시 두 발급용 파일이 있는 폴더를 지정하세요.");
  const [[, , id, password]] = await read(folder, "admin", 1);
  if (
    id !== "ssafy17_admin" ||
    typeof password !== "string" ||
    password.length < 9 ||
    password.length > 128
  )
    throw Error("관리자 초기 발급 정보 오류");
  const students = await read(folder, "students", 2000),
    seen = new Set(),
    accounts = [];
  for (const [i, row] of students.entries()) {
    const [, n, login, p, assigned, active] = row;
    if (
      n !== i + 1 ||
      login !== "ssafy17_" + String(n).padStart(4, "0") ||
      typeof p !== "string" ||
      !/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])[a-zA-Z0-9]{6}$/.test(p) ||
      seen.has(p) ||
      assigned !== "미배정" ||
      active !== "비활성화"
    )
      throw Error("교육생 발급 정보 오류 " + (i + 2) + "행");
    seen.add(p);
  }
  console.log(
    "발급 정보 확인 완료. 2,000개 계정의 초기 비밀번호를 해시 처리합니다.",
  );
  for (let i = 0; i < students.length; i += 4)
    await Promise.all(
      students
        .slice(i, i + 4)
        .map(async ([, , id, p]) => accounts.push({ id, pw: await hash(p) })),
    );
  const pw = await hash(password);
  await db.transaction(async (tx) => {
    if ((await tx.query("select id from students limit 1")).rows.length)
      throw Error("기존 데이터가 있어 중단합니다.");
    await tx.query("insert into local_admin(id,pw) values ($1,$2)", [id, pw]);
    await tx.query(
      "insert into students(id,pw) select id,pw from json_to_recordset($1::json) as t(id text,pw text)",
      [JSON.stringify(accounts)],
    );
    await tx.query("insert into audit(actor,action,target) values ($1,$2,$3)", [
      id,
      "발급 파일 최초 등록",
      "교육생 2000명",
    ]);
  });
  return { id, pw, must_change: true };
}
module.exports = { initialize };
if (require.main === module) {
  process.umask(0o077);
  if (process.env.NODE_ENV === "production") throw Error("개발 전용");
  const key = ".env.issued-totp";
  if (!fs.existsSync(key)) {
    if (fs.existsSync("issued-db"))
      throw Error("기존 인증 앱 키를 복구하세요.");
    fs.writeFileSync(key, new Secret({ size: 20 }).base32, {
      flag: "wx",
      mode: 0o600,
    });
  }
  process.env.ADMIN_SECRET = fs.readFileSync(key, "utf8").trim();
  require("./server")
    .create("./issued-db", true, { folder: process.argv[2] })
    .then(({ app }) =>
      app.listen(3030, "127.0.0.1", () =>
        console.log(
          "개발용 · 기간 제한 해제 · http://127.0.0.1:3030/admin · .env.issued-totp 키로 인증 앱 등록",
        ),
      ),
    )
    .catch((e) => {
      console.error(
        "초기화 실패. 엑셀 파일 경로와 기존 DB를 확인하세요.",
        e.code || "",
      );
      process.exit(1);
    });
}
