const { randomInt } = require("node:crypto"),
  argon = require("argon2"),
  Excel = require("exceljs");
const hash = (p) =>
  argon.hash(p, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    type: argon.argon2id,
  });
function sheet(book, title, rows, keys = Object.keys(rows[0] || {})) {
  const s = book.addWorksheet(title, {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  if (!keys.length) keys = ["조회 결과 없음"];
  s.addRow(keys);
  for (const r of rows) s.addRow(keys.map((k) => r[k] ?? ""));
  s.columns.forEach((c, i) => (c.width = Math.max(23, keys[i].length * 2 + 4)));
  s.eachRow((row, i) => {
    if (i > 1)
      row.eachCell((cell) => {
        if (typeof cell.value !== "string") return;
        if (/^\d+(\.\d+)?%$/.test(cell.value)) {
          cell.value = parseFloat(cell.value) / 100;
          cell.numFmt = "0.0%";
        } else if (/^[=+@-]/.test(cell.value)) cell.value = "'" + cell.value;
        else if (cell.value.length > 14)
          cell.alignment = { wrapText: true, vertical: "middle" };
      });
  });
  s.getRow(1).eachCell((c) => {
    c.font = { bold: true };
    c.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFFD650" },
    };
  });
  s.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: keys.length },
  };
}
async function generate() {
  const seen = new Set(),
    accounts = [],
    rows = [],
    book = new Excel.Workbook();
  for (let i = 1; i <= 2000; i++) {
    let p;
    do {
      p = Array.from(
        { length: 6 },
        () =>
          "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[
            randomInt(62)
          ],
      ).join("");
    } while (
      seen.has(p) ||
      !/[A-Z]/.test(p) ||
      !/[a-z]/.test(p) ||
      !/[0-9]/.test(p)
    );
    seen.add(p);
    rows.push({
      순번: i,
      "교육생 아이디": "ssafy17_" + String(i).padStart(4, "0"),
      "최초 발급 비밀번호": p,
      "계정 배정 상태": "미배정",
      "계정 활성 상태": "비활성화",
    });
  }
  for (let i = 0; i < 2000; i += 4)
    await Promise.all(
      rows
        .slice(i, i + 4)
        .map(async (r) =>
          accounts.push({
            id: r["교육생 아이디"],
            pw: await hash(r["최초 발급 비밀번호"]),
          }),
        ),
    );
  sheet(book, "최초 발급", rows);
  return { accounts, file: await book.xlsx.writeBuffer() };
}
module.exports = { generate, hash, sheet };
