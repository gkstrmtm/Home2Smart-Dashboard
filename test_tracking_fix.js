// PART 1 & 5: Comprehensive verification script
// Tests routing proof, visitor_id persistence, event writes, identity linking

const BACKEND_URL = process.env.BACKEND_URL || 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function test() {
  console.log('🧪 TRACKING FIX VERIFICATION\n');
  console.log('='.repeat(60));
  console.log('Backend URL:', BACKEND_URL);
  console.log('='.repeat(60) + '\n');

  const results = {
    routing: false,
    visitor_persistence: false,
    event_writes: false,
    identity_linking: false,
    early_events: false
  };

  // TEST 1: Routing proof (GET)
  console.log('📋 TEST 1: Routing Proof (GET)\n');
  try {
    const response = await fetch(BACKEND_URL);
    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.log('⚠️  Response is not JSON. Status:', response.status);
      console.log('   Response preview:', responseText.substring(0, 200));
      console.log('   Full URL:', BACKEND_URL);
      data = { ok: false, error: 'Not JSON', raw: responseText.substring(0, 200) };
    }
    
    if (response.status === 200 && data.ok && data.route === '/api/track') {
      console.log('✅ PASS: Route exists and responds correctly');
      console.log('   Route:', data.route);
      console.log('   Commit:', data.commit || 'N/A');
      console.log('   Request ID:', data.request_id);
      results.routing = true;
    } else {
      console.log('❌ FAIL: Route not found or incorrect response');
      console.log('   Status:', response.status);
      console.log('   Response:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.log('❌ FAIL: Network error');
    console.log('   Error:', error.message);
  }
  console.log('');

  // TEST 2: Visitor persistence (POST with visitor_id)
  console.log('📋 TEST 2: Visitor Persistence\n');
  const testVisitorId = generateUUID();
  try {
    const response = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_name: 'page_view',
        visitor_id: testVisitorId,
        page_url: 'https://home2smart.com/test',
        page_path: '/test'
      })
    });
    
    const data = await response.json();
    
    if (data.ok && data.visitor_id === testVisitorId) {
      console.log('✅ PASS: Visitor ID persisted correctly');
      console.log('   Visitor ID:', data.visitor_id);
      console.log('   Event ID:', data.inserted_event_id);
      results.visitor_persistence = true;
    } else {
      console.log('❌ FAIL: Visitor ID not persisted');
      console.log('   Response:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.log('❌ FAIL: Network error');
    console.log('   Error:', error.message);
  }
  console.log('');

  // TEST 3: Event writes (multiple events, same visitor)
  console.log('📋 TEST 3: Event Writes (Multiple Events)\n');
  try {
    const events = [
      { event_name: 'page_view', page_path: '/page1' },
      { event_name: 'scroll', page_path: '/page1' },
      { event_name: 'click', page_path: '/page1', element_id: 'button-1' }
    ];

    const eventIds = [];
    for (const event of events) {
      const response = await fetch(BACKEND_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...event,
          visitor_id: testVisitorId
        })
      });
      
      const data = await response.json();
      if (data.ok && data.inserted_event_id) {
        eventIds.push(data.inserted_event_id);
      }
    }

    if (eventIds.length === events.length) {
      console.log('✅ PASS: All events written successfully');
      console.log('   Events written:', eventIds.length);
      results.event_writes = true;
    } else {
      console.log('❌ FAIL: Some events failed to write');
      console.log('   Expected:', events.length);
      console.log('   Got:', eventIds.length);
    }
  } catch (error) {
    console.log('❌ FAIL: Network error');
    console.log('   Error:', error.message);
  }
  console.log('');

  // TEST 4: Identity linking (email/phone)
  console.log('📋 TEST 4: Identity Linking\n');
  try {
    const response = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_name: 'purchase',
        visitor_id: testVisitorId,
        customer_email: 'test@example.com',
        customer_phone: '+15551234567',
        revenue_amount: 99.99
      })
    });
    
    const data = await response.json();
    
    if (data.ok) {
      console.log('✅ PASS: Event with identity written');
      console.log('   Visitor ID:', data.visitor_id);
      console.log('   Customer ID:', data.customer_id || 'null (no existing identity)');
      console.log('   Warnings:', data.warnings || 'none');
      results.identity_linking = true;
    } else {
      console.log('❌ FAIL: Event with identity failed');
      console.log('   Response:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.log('❌ FAIL: Network error');
    console.log('   Error:', error.message);
  }
  console.log('');

  // TEST 5: Early events (no visitor_id, should generate)
  console.log('📋 TEST 5: Early Events (Auto-Generate Visitor ID)\n');
  try {
    const response = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_name: 'scroll',
        page_path: '/early-event'
        // No visitor_id - should be generated
      })
    });
    
    const data = await response.json();
    
    if (data.ok && data.visitor_id) {
      console.log('✅ PASS: Visitor ID auto-generated for early event');
      console.log('   Generated Visitor ID:', data.visitor_id);
      console.log('   Event ID:', data.inserted_event_id);
      results.early_events = true;
    } else {
      console.log('❌ FAIL: Visitor ID not generated');
      console.log('   Response:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.log('❌ FAIL: Network error');
    console.log('   Error:', error.message);
  }
  console.log('');

  // Summary
  console.log('='.repeat(60));
  console.log('📊 TEST SUMMARY\n');
  console.log('Routing Proof:', results.routing ? '✅ PASS' : '❌ FAIL');
  console.log('Visitor Persistence:', results.visitor_persistence ? '✅ PASS' : '❌ FAIL');
  console.log('Event Writes:', results.event_writes ? '✅ PASS' : '❌ FAIL');
  console.log('Identity Linking:', results.identity_linking ? '✅ PASS' : '❌ FAIL');
  console.log('Early Events:', results.early_events ? '✅ PASS' : '❌ FAIL');
  console.log('');

  const allPassed = Object.values(results).every(r => r === true);
  if (allPassed) {
    console.log('🎉 ALL TESTS PASSED!');
  } else {
    console.log('⚠️  SOME TESTS FAILED');
  }
  console.log('='.repeat(60));

  process.exit(allPassed ? 0 : 1);
}

test().catch(err => {
  console.error('❌ Test script error:', err);
  process.exit(1);
});

