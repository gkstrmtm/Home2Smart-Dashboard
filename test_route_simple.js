// Simple test to verify GET route is working
const BACKEND_URL = 'https://h2s-backend.vercel.app/api/track';

async function test() {
  console.log('🧪 Testing GET /api/track\n');
  
  try {
    const response = await fetch(BACKEND_URL);
    const text = await response.text();
    console.log('Status:', response.status);
    console.log('Response:', text);
    
    if (response.status === 200) {
      const data = JSON.parse(text);
      if (data.ok && (data.route === 'api/track' || data.route === '/api/track')) {
        console.log('\n✅ SUCCESS: Route is working!');
        console.log('   Build:', data.build || 'N/A');
        return true;
      } else {
        console.log('\n❌ FAIL: Wrong response format');
        console.log('   Expected: { ok: true, route: "api/track" }');
        console.log('   Got:', JSON.stringify(data, null, 2));
        return false;
      }
    } else {
      console.log('\n❌ FAIL: Non-200 status');
      return false;
    }
  } catch (error) {
    console.log('\n❌ ERROR:', error.message);
    return false;
  }
}

// Test POST with no visitor_id (should auto-generate)
async function testPost() {
  console.log('\n🧪 Testing POST /api/track (auto-generate visitor_id)\n');
  
  try {
    const response = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_name: 'test_event',
        page_url: 'https://test.com'
      })
    });
    
    const text = await response.text();
    console.log('Status:', response.status);
    console.log('Response:', text);
    
    if (response.status === 200) {
      const data = JSON.parse(text);
      if (data.ok && data.visitor_id && data.inserted_event_id) {
        console.log('\n✅ SUCCESS: POST working, visitor_id auto-generated!');
        console.log('   Visitor ID:', data.visitor_id);
        console.log('   Event ID:', data.inserted_event_id);
        return true;
      } else {
        console.log('\n❌ FAIL: Wrong response format');
        return false;
      }
    } else {
      console.log('\n❌ FAIL: Non-200 status');
      return false;
    }
  } catch (error) {
    console.log('\n❌ ERROR:', error.message);
    return false;
  }
}

(async () => {
  const getResult = await test();
  const postResult = await testPost();
  
  console.log('\n' + '='.repeat(60));
  if (getResult && postResult) {
    console.log('✅ ALL TESTS PASSED');
  } else {
    console.log('⚠️  SOME TESTS FAILED');
  }
  console.log('='.repeat(60));
})();

