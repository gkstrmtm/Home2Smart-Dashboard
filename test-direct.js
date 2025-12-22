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
            console.log(` Success: ${JSON.stringify(json).substring(0, 100)}...`);
          } else {
            console.log(` Error: ${json.error?.substring(0, 200)}`);
          }
        } catch (e) {
          console.log(` Parse Error: ${data.substring(0, 200)}`);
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
  console.log("Testing DATABASE_URL with direct connection (port 5432)...\n");
  await testEndpoint("training");
  await testEndpoint("candidates");
  await testEndpoint("hours");
})();
