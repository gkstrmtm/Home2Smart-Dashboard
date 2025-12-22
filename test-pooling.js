const https = require("https");

const API = "https://h2s-backend.vercel.app";

function testEndpoint(action) {
  return new Promise((resolve) => {
    https.get(`${API}/api/v1?action=${action}`, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        console.log(`\n[${action}] Status: ${res.statusCode}`);
        try {
          const json = JSON.parse(data);
          if (json.ok) {
            console.log(` SUCCESS`);
            if (Array.isArray(json.data)) {
              console.log(`   Records: ${json.data.length}`);
            }
          } else {
            console.log(` Error: ${json.error?.substring(0, 150)}`);
          }
        } catch (e) {
          console.log(` Parse Error: ${data.substring(0, 150)}`);
        }
        resolve();
      });
    }).on("error", (e) => {
      console.log(` Request failed: ${e.message}`);
      resolve();
    });
  });
}

(async () => {
  console.log("");
  console.log("Testing with CORRECT pooling connection");
  console.log("");
  await testEndpoint("training");
  await testEndpoint("candidates");
  await testEndpoint("hours");
  await testEndpoint("tasks");
  console.log("\n\n");
})();
