/**
 * Test the actual deployed URL from the deployment
 */
const DEPLOYED_URL = 'https://backend-2fajdv2tu-tabari-ropers-projects-6f2e090b.vercel.app/api/track';
const PROD_URL = 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function testURL(url, name) {
  console.log(`\n🔍 Testing ${name}: ${url}\n`);
  
  const visitorId = generateUUID();
  const event = {
    event_type: 'page_view',
    visitor_id: visitorId,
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

    const data = await response.json();
    console.log(`  Status: ${response.status}`);
    console.log(`  Success: ${data.ok}`);
    console.log(`  Error: ${data.error || 'None'}`);
    
    if (data.hint) {
      console.log(`  ✅ NEW CODE DEPLOYED! Hint: ${data.hint}`);
    } else {
      console.log(`  ❌ Old code still running`);
    }
    
    return data;
  } catch (error) {
    console.log(`  ❌ Network error: ${error.message}`);
    return null;
  }
}

async function test() {
  console.log('='.repeat(60));
  console.log('Testing Both URLs');
  console.log('='.repeat(60));
  
  await testURL(DEPLOYED_URL, 'Deployed URL');
  await testURL(PROD_URL, 'Production URL');
  
  console.log('\n' + '='.repeat(60));
}

test();

