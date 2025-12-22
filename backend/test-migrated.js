const https = require("https");

const API = "https://h2s-backend.vercel.app";

console.log("\n");
console.log("Testing endpoints with migrated data");
console.log("\n");

function test(action) {
  return new Promise((resolve) => {
    https.get(`${API}/api/v1?action=${action}`, (res) => {
      let data = "";
      res.on("data", (c) => data += c);
      res.on("end", () => {
        try {
          const json = JSON.parse(data);
          if (json.ok && Array.isArray(json.data)) {
            console.log(` ${action}: ${json.data.length} records`);
          } else {
            console.log(`  ${action}: ${JSON.stringify(json).substring(0, 80)}`);
          }
        } catch {
          console.log(` ${action}: Parse error`);
        }
        resolve();
      });
    }).on("error", (e) => { console.log(` ${action}: ${e.message}`); resolve(); });
  });
}

(async () => {
  await test("candidates");
  await test("hours");
  await test("tasks");
  console.log("\n\n");
})();
