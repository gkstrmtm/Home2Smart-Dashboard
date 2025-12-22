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
            console.log(` SUCCESS - ${Array.isArray(json.data) ? json.data.length + ' records' : 'Response OK'}`);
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
  console.log("\n");
  console.log("Testing ALL endpoints after setup.sql");
  console.log("");
  
  await testEndpoint("training");
  await testEndpoint("candidates");
  await testEndpoint("hours");
  await testEndpoint("tasks");
  
  console.log("\n\n");
})();
