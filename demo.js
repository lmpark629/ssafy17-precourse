const { Secret } = require("otpauth"),
  fs = require("node:fs");
const { create } = require("./server");
process.umask(0o077);
if (process.env.NODE_ENV === "production" || !process.stdin.isTTY)
  throw Error("로컬 터미널에서 실행하세요.");
async function setup() {
  const path = ".env.totp";
  if (!fs.existsSync(path))
    fs.writeFileSync(path, new Secret({ size: 20 }).base32, {
      flag: "wx",
      mode: 0o600,
    });
  process.env.ADMIN_SECRET = fs.readFileSync(path, "utf8").trim();
  process.env.ADMIN_ID = "operator";
  console.log(
    "로컬 테스트 전용 · 기간 제한 해제 · 인증 앱에 .env.totp 파일의 키를 등록하세요.",
  );
  process.stdout.write(
    "이번 실행에 사용할 관리자 비밀번호를 15자 이상 입력하세요 (입력 숨김) ",
  );
  const input = process.stdin;
  input.setRawMode(true);
  input.setEncoding("utf8");
  input.resume();
  try {
    process.env.ADMIN_PASSWORD = await new Promise((resolve) => {
      let value = "";
      function read(s) {
        for (const ch of s) {
          if (ch === "\u0003") {
            value = "";
            resolve(value);
            return;
          }
          if (ch === "\r" || ch === "\n") {
            input.off("data", read);
            resolve(value);
            return;
          }
          if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1);
          else if (ch >= " ") value += ch;
        }
      }
      input.on("data", read);
    });
  } finally {
    input.setRawMode(false);
    input.pause();
  }
  if (process.env.ADMIN_PASSWORD.length < 15)
    throw Error("15자 이상 입력하세요.");
  const { app } = await create("./private-db", true);
  app.listen(3030, "127.0.0.1", () =>
    console.log("\nhttp://127.0.0.1:3030/admin · operator"),
  );
}
setup();
