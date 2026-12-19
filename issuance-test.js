const assert = require("node:assert/strict");
require("./issue")
  .generate()
  .then(async ({ accounts, file }) => {
    const b = new (require("exceljs").Workbook)();
    await b.xlsx.load(file);
    const rows = b.worksheets[0].getSheetValues().slice(2);
    assert.equal(rows.length, 2000);
    assert.equal(new Set(rows.map((r) => r[3])).size, 2000);
    for (const [, i, id, p, a, s] of rows) {
      assert.equal(id, "ssafy17_" + String(i).padStart(4, "0"));
      assert.match(p, /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z0-9]{6}$/);
      assert.equal(a, "활성화");
      assert.equal(s, undefined);
    }
    assert.equal(accounts.length, 2000);
    assert(
      await require("argon2").verify(
        accounts.find((x) => x.id === rows[0][2]).pw,
        rows[0][3],
      ),
    );
    console.log("2000 PASS");
  });
