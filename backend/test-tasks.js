const https = require('https');

console.log('\n━━━ Testing Tasks API ━━━\n');

https.get('https://h2s-backend.vercel.app/api/v1?action=tasks', (res) => {
  let data = '';
  res.on('data', (c) => data += c);
  res.on('end', () => {
    const json = JSON.parse(data);
    if (json.ok && json.tasks) {
      console.log(`✅ Tasks returned: ${json.tasks.length}`);
      console.log('\nFirst task fields:');
      console.log(JSON.stringify(json.tasks[0], null, 2));
    } else {
      console.log('❌ Error:', json.error);
    }
  });
});
