const https = require("https");

https.get("https://h2s-backend.vercel.app/api/v1?action=candidates&stage=all", (res) => {
  let data = "";
  res.on("data", (c) => data += c);
  res.on("end", () => {
    const json = JSON.parse(data);
    if (json.ok && Array.isArray(json.data)) {
      console.log(`\n API returned ${json.data.length} candidates\n`);
      
      const stages = {};
      json.data.forEach(c => {
        stages[c.Current_Stage] = (stages[c.Current_Stage] || 0) + 1;
      });
      
      console.log("Stage breakdown:");
      Object.entries(stages).forEach(([k, v]) => {
        console.log(`  ${k}: ${v}`);
      });
      
      console.log("\nSample candidate:");
      console.log(JSON.stringify(json.data[0], null, 2).substring(0, 500));
    } else {
      console.log("Error:", json.error);
    }
  });
}).on("error", (e) => console.log("Error:", e.message));
