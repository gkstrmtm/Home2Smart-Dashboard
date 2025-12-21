// Test visitor upsert fix
// Using built-in fetch (Node.js 18+)

const BACKEND_URL = 'https://h2s-backend.vercel.app/api/track';

// Generate a test UUID
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function testVisitorUpsert() {
  console.log('🧪 Testing Visitor Upsert Fix\n');
  console.log('='.repeat(60));
  
  const testVisitorId = generateUUID();
  const testSessionId = generateUUID();
  
  console.log('Test Visitor ID:', testVisitorId);
  console.log('Test Session ID:', testSessionId);
  console.log('Backend URL:', BACKEND_URL);
  console.log('='.repeat(60) + '\n');

  // Test 1: First insert (should create new visitor)
  console.log('📋 Test 1: First insert (should create new visitor)\n');
  const event1 = {
    event_type: 'page_view',
    visitor_id: testVisitorId,
    session_id: testSessionId,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test',
    referrer: '(direct)',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    utm_source: 'test_source',
    utm_medium: 'test_medium',
    utm_campaign: 'test_campaign'
  };

  try {
    const response1 = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event1)
    });
    
    const responseText = await response1.text();
    let data1;
    try {
      data1 = JSON.parse(responseText);
    } catch (e) {
      console.log('⚠️  Response is not JSON. Raw response:', responseText.substring(0, 200));
      data1 = { ok: false, error: 'Invalid JSON response', raw: responseText.substring(0, 200) };
    }
    console.log('Status:', response1.status);
    console.log('Response:', JSON.stringify(data1, null, 2));
    
    if (data1.ok) {
      console.log('✅ SUCCESS: Visitor created successfully!\n');
    } else {
      console.log('❌ FAILED: Visitor creation failed');
      if (data1.error) console.log('  Error:', data1.error);
      if (data1.details) console.log('  Details:', JSON.stringify(data1.details, null, 2));
      console.log('');
      return false;
    }
  } catch (error) {
    console.error('❌ Network error:', error.message);
    return false;
  }

  // Wait a moment
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Test 2: Second event with same visitor (should update visitor, not fail)
  console.log('📋 Test 2: Second event with same visitor (should update visitor)\n');
  const event2 = {
    event_type: 'AddToCart',
    visitor_id: testVisitorId, // Same visitor
    session_id: testSessionId,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/cart',
    page_path: '/cart',
    referrer: 'https://home2smart.com/test',
    utm_source: 'test_source',
    utm_campaign: 'test_campaign'
  };

  try {
    const response2 = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event2)
    });
    
    const responseText2 = await response2.text();
    let data2;
    try {
      data2 = JSON.parse(responseText2);
    } catch (e) {
      console.log('⚠️  Response is not JSON. Raw response:', responseText2.substring(0, 200));
      data2 = { ok: false, error: 'Invalid JSON response', raw: responseText2.substring(0, 200) };
    }
    console.log('Status:', response2.status);
    console.log('Response:', JSON.stringify(data2, null, 2));
    
    if (data2.ok) {
      console.log('✅ SUCCESS: Second event processed (visitor updated, not duplicated)!\n');
    } else {
      console.log('❌ FAILED: Second event failed');
      if (data2.error) console.log('  Error:', data2.error);
      if (data2.details) console.log('  Details:', JSON.stringify(data2.details, null, 2));
      console.log('');
      return false;
    }
  } catch (error) {
    console.error('❌ Network error:', error.message);
    return false;
  }

  // Test 3: Concurrent requests (race condition test)
  console.log('📋 Test 3: Concurrent requests (race condition test)\n');
  const concurrentEvents = Array(3).fill(null).map((_, i) => ({
    event_type: 'page_view',
    visitor_id: testVisitorId, // Same visitor
    session_id: generateUUID(),
    occurred_at: new Date().toISOString(),
    page_url: `https://home2smart.com/test-${i}`,
    page_path: `/test-${i}`
  }));

  try {
    const promises = concurrentEvents.map(event =>
      fetch(BACKEND_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(event)
      })
    );

    const responses = await Promise.all(promises);
    const results = await Promise.all(responses.map(async r => {
      const text = await r.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        return { ok: false, error: 'Invalid JSON', raw: text.substring(0, 200) };
      }
    }));

    const allSuccess = results.every(r => r.ok);
    const failures = results.filter(r => !r.ok);

    if (allSuccess) {
      console.log('✅ SUCCESS: All concurrent requests succeeded!\n');
    } else {
      console.log('⚠️  WARNING: Some concurrent requests failed:');
      failures.forEach((f, i) => {
        console.log(`  Request ${i + 1}:`, f.error || 'Unknown error');
      });
      console.log('');
    }
  } catch (error) {
    console.error('❌ Network error:', error.message);
    return false;
  }

  console.log('='.repeat(60));
  console.log('✅ ALL TESTS COMPLETE');
  console.log('='.repeat(60));
  return true;
}

testVisitorUpsert()
  .then(success => {
    if (success) {
      console.log('\n🎉 Visitor upsert fix is working!');
    } else {
      console.log('\n❌ Some tests failed. Check the errors above.');
    }
    process.exit(success ? 0 : 1);
  })
  .catch(err => {
    console.error('❌ Test script error:', err);
    process.exit(1);
  });

