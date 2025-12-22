const https = require("https");

const API = "https://h2s-backend.vercel.app";

console.log("\n");
console.log("TESTING ALL ENDPOINTS AFTER REVERT");
console.log("\n");

function test(action, params = "") {
  return new Promise((resolve) => {
    https.get(`${API}/api/v1?action=${action}${params}`, (res) => {
      let data = "";
      res.on("data", (c) => data += c);
      res.on("end", () => {
        try {
          const json = JSON.parse(data);
          if (json.ok) {
            if (json.data) {
              const sample = json.data[0];
              console.log(` ${action}: ${json.data.length} records`);
              if (sample) {
                console.log(`   Fields: ${Object.keys(sample).slice(0, 5).join(", ")}...`);
              }
            } else if (json.tasks) {
              console.log(` tasks: ${json.tasks.length} records`);
              console.log(`   Sample: "${json.tasks[0].Title?.substring(0, 30)}"`);
            } else if (json.hours) {
              console.log(` hours: ${json.hours.length} records`);
            } else if (json.training) {
              console.log(` training: ${json.training.length} records`);
            } else {
              console.log(` ${action}: SUCCESS`);
            }
          } else {
            console.log(` ${action}: ${json.error?.substring(0, 80)}`);
          }
        } catch (e) {
          console.log(` ${action}: Parse error`);
        }
        resolve();
      });
    }).on("error", (e) => {
      console.log(` ${action}: ${e.message}`);
      resolve();
    });
  });
}

(async () => {
  await test("candidates", "&stage=all");
  await test("tasks");
  await test("hours", "&vaName=ROSEL");
  await test("training");
  
  console.log("\n\n");
})();
