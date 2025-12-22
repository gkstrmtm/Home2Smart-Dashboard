const https = require("https");

const API = "https://h2s-backend.vercel.app";

function test(action, params = "") {
  return new Promise((resolve) => {
    const url = `${API}/api/v1?action=${action}${params}`;
    https.get(url, (res) => {
      let data = "";
      res.on("data", (c) => data += c);
      res.on("end", () => {
        console.log(`\n[${action}] Status: ${res.statusCode}`);
        try {
          const json = JSON.parse(data);
          if (json.ok) {
            if (Array.isArray(json.data)) {
              console.log(` SUCCESS - ${json.data.length} records`);
            } else if (json.tasks) {
              console.log(` SUCCESS - ${json.tasks.length} tasks`);
            } else if (json.hours) {
              console.log(` SUCCESS - ${json.hours.length} hours`);
            } else if (json.training) {
              console.log(` SUCCESS - ${json.training.length} training`);
            } else {
              console.log(` SUCCESS`);
            }
          } else {
            console.log(` ERROR: ${json.error?.substring(0, 200)}`);
          }
        } catch (e) {
          console.log(` PARSE ERROR: ${data.substring(0, 200)}`);
        }
        resolve();
      });
    }).on("error", (e) => {
      console.log(` REQUEST FAILED: ${e.message}`);
      resolve();
    });
  });
}

(async () => {
  console.log("\n");
  console.log("COMPREHENSIVE ENDPOINT TEST");
  console.log("");
  
  await test("candidates", "&stage=all");
  await test("hours", "&vaName=ROSEL");
  await test("training");
  await test("tasks");
  await test("vaKnowledgeProfile", "&vaName=ROSEL");
  
  console.log("\n\n");
})();
