/**
 * Test the new deployment URL
 */
const NEW_DEPLOYMENT = 'https://h2s-backend-m45cg1pg1-tabari-ropers-projects-6f2e090b.vercel.app/api/track';
const PROD_URL = 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function test(url, name) {
  console.log(`\n🔍 Testing ${name}: ${url}\n`);
  
  const event = {
    event_type: 'page_view',
    visitor_id: generateUUID(),
    session_id: generateUUID(),
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test'
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event)
    });

    const text = await response.text();
    console.log(`Status: ${response.status}`);
    
    if (response.status === 404) {
      console.log('❌ 404 - Endpoint not found');
      return;
    }
    
    try {
      const data = JSON.parse(text);
      console.log(`Success: ${data.ok}`);
      console.log(`Error: ${data.error || 'None'}`);
      
      if (data.hint) {
        console.log(`✅ NEW CODE! Hint: ${data.hint}`);
      } else {
        console.log(`❌ Old code`);
      }
      
      if (data.ok) {
        console.log(`✅ SUCCESS! Visitor and event created!`);
      }
    } catch (e) {
      console.log('Response:', text.substring(0, 200));
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

async function run() {
  console.log('='.repeat(60));
  await test(NEW_DEPLOYMENT, 'New Deployment URL');
  await test(PROD_URL, 'Production URL');
  console.log('\n' + '='.repeat(60));
}

run();

