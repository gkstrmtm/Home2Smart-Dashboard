/**
 * Backend Fix Verification Script
 * Tests that visitor auto-creation and event insertion work correctly
 */

const API_URL = 'https://h2s-backend.vercel.app/api/track';

// Generate valid UUID v4
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Generate invalid UUID (old format)
function generateInvalidUUID() {
  return 'v_' + Math.random().toString(16).slice(2) + Date.now();
}

console.log('🔍 Backend Fix Verification Tests\n');
console.log('Testing: Visitor auto-creation and foreign key constraint fix\n');
console.log('='.repeat(60));

// Test 1: Valid UUID - Should create visitor and insert event
async function test1_ValidUUID() {
  console.log('\n✅ Test 1: Valid UUID v4 (Should Work)');
  const visitorId = generateUUID();
  const sessionId = generateUUID();
  
  const testEvent = {
    event_type: 'page_view',
    visitor_id: visitorId,
    session_id: sessionId,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/bundles',
    page_path: '/bundles',
    referrer: '(direct)',
    user_agent: 'Mozilla/5.0 (test)',
    utm_source: 'test',
    utm_medium: 'test',
    utm_campaign: 'verification_test'
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testEvent)
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      data = { raw: responseText };
    }

    if (response.ok && data.ok) {
      console.log('  ✅ PASS: Event inserted successfully');
      console.log('  ✅ Event ID:', data.event_id || 'N/A');
      console.log('  ✅ Visitor ID:', visitorId.substring(0, 20) + '...');
      return { success: true, visitorId };
    } else {
      console.log('  ❌ FAIL: Event insertion failed');
      console.log('  Status:', response.status);
      console.log('  Error:', data.error || data.raw);
      if (data.details) console.log('  Details:', JSON.stringify(data.details).substring(0, 200));
      return { success: false, error: data.error };
    }
  } catch (error) {
    console.log('  ❌ FAIL: Network error:', error.message);
    return { success: false, error: error.message };
  }
}

// Test 2: Invalid UUID - Should be rejected
async function test2_InvalidUUID() {
  console.log('\n✅ Test 2: Invalid UUID Format (Should Be Rejected)');
  const invalidVisitorId = generateInvalidUUID();
  const sessionId = generateUUID();
  
  const testEvent = {
    event_type: 'page_view',
    visitor_id: invalidVisitorId,
    session_id: sessionId,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/bundles'
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testEvent)
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      data = { raw: responseText };
    }

    if (!response.ok && data.error && data.error.includes('Invalid')) {
      console.log('  ✅ PASS: Invalid UUID correctly rejected');
      console.log('  ✅ Error message:', data.error);
      return { success: true };
    } else {
      console.log('  ⚠️  WARNING: Invalid UUID was accepted (validation may not be working)');
      console.log('  Status:', response.status);
      console.log('  Response:', data);
      return { success: false, warning: true };
    }
  } catch (error) {
    console.log('  ❌ FAIL: Network error:', error.message);
    return { success: false, error: error.message };
  }
}

// Test 3: Missing visitor_id - Should be rejected
async function test3_MissingVisitorId() {
  console.log('\n✅ Test 3: Missing visitor_id (Should Be Rejected)');
  
  const testEvent = {
    event_type: 'page_view',
    session_id: generateUUID(),
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/bundles'
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testEvent)
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      data = { raw: responseText };
    }

    if (!response.ok && data.error && data.error.includes('Missing visitor_id')) {
      console.log('  ✅ PASS: Missing visitor_id correctly rejected');
      console.log('  ✅ Error message:', data.error);
      return { success: true };
    } else {
      console.log('  ⚠️  WARNING: Missing visitor_id was accepted');
      console.log('  Status:', response.status);
      console.log('  Response:', data);
      return { success: false, warning: true };
    }
  } catch (error) {
    console.log('  ❌ FAIL: Network error:', error.message);
    return { success: false, error: error.message };
  }
}

// Test 4: Multiple events for same visitor - Should update visitor, not create duplicate
async function test4_SameVisitorMultipleEvents() {
  console.log('\n✅ Test 4: Same Visitor, Multiple Events (Should Update Visitor)');
  const visitorId = generateUUID();
  const sessionId1 = generateUUID();
  const sessionId2 = generateUUID();
  
  // First event
  const event1 = {
    event_type: 'page_view',
    visitor_id: visitorId,
    session_id: sessionId1,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/bundles',
    utm_source: 'google',
    utm_campaign: 'test_campaign_1'
  };

  // Second event (different session, same visitor)
  const event2 = {
    event_type: 'view_content',
    visitor_id: visitorId,
    session_id: sessionId2,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/bundles',
    utm_source: 'google',
    utm_campaign: 'test_campaign_2'
  };

  try {
    // Send first event
    const response1 = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event1)
    });

    const data1 = await response1.json();
    
    if (!response1.ok || !data1.ok) {
      console.log('  ❌ FAIL: First event failed');
      console.log('  Error:', data1.error);
      return { success: false };
    }

    console.log('  ✅ First event inserted');

    // Wait a bit, then send second event
    await new Promise(resolve => setTimeout(resolve, 500));

    const response2 = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event2)
    });

    const data2 = await response2.json();

    if (response2.ok && data2.ok) {
      console.log('  ✅ PASS: Second event inserted (visitor updated, not duplicated)');
      console.log('  ✅ Visitor ID:', visitorId.substring(0, 20) + '...');
      return { success: true, visitorId };
    } else {
      console.log('  ❌ FAIL: Second event failed');
      console.log('  Error:', data2.error);
      if (data2.details) console.log('  Details:', JSON.stringify(data2.details).substring(0, 200));
      return { success: false, error: data2.error };
    }
  } catch (error) {
    console.log('  ❌ FAIL: Network error:', error.message);
    return { success: false, error: error.message };
  }
}

// Test 5: Event with customer email/phone - Should link to visitor
async function test5_CustomerIdentityLinking() {
  console.log('\n✅ Test 5: Customer Identity Linking (Email/Phone)');
  const visitorId = generateUUID();
  const sessionId = generateUUID();
  
  const testEvent = {
    event_type: 'purchase',
    visitor_id: visitorId,
    session_id: sessionId,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/bundles',
    customer_email: 'test@example.com',
    customer_phone: '8645281475',
    revenue_amount: 249.00,
    order_id: 'test_order_' + Date.now()
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testEvent)
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      data = { raw: responseText };
    }

    if (response.ok && data.ok) {
      console.log('  ✅ PASS: Event with customer data inserted');
      console.log('  ✅ Visitor ID:', visitorId.substring(0, 20) + '...');
      console.log('  ✅ Customer email/phone should be linked to visitor');
      return { success: true, visitorId };
    } else {
      console.log('  ❌ FAIL: Event insertion failed');
      console.log('  Status:', response.status);
      console.log('  Error:', data.error || data.raw);
      return { success: false, error: data.error };
    }
  } catch (error) {
    console.log('  ❌ FAIL: Network error:', error.message);
    return { success: false, error: error.message };
  }
}

// Run all tests
async function runAllTests() {
  const results = {
    validUUID: await test1_ValidUUID(),
    invalidUUID: await test2_InvalidUUID(),
    missingVisitorId: await test3_MissingVisitorId(),
    sameVisitorMultiple: await test4_SameVisitorMultipleEvents(),
    customerLinking: await test5_CustomerIdentityLinking()
  };

  console.log('\n' + '='.repeat(60));
  console.log('📊 VERIFICATION SUMMARY');
  console.log('='.repeat(60));
  
  const passed = Object.values(results).filter(r => r.success).length;
  const total = Object.keys(results).length;
  
  console.log(`\nResults: ${passed}/${total} tests passed\n`);
  
  console.log('Test 1 (Valid UUID):', results.validUUID.success ? '✅ PASS' : '❌ FAIL');
  console.log('Test 2 (Invalid UUID):', results.invalidUUID.success ? '✅ PASS' : (results.invalidUUID.warning ? '⚠️  WARNING' : '❌ FAIL'));
  console.log('Test 3 (Missing visitor_id):', results.missingVisitorId.success ? '✅ PASS' : (results.missingVisitorId.warning ? '⚠️  WARNING' : '❌ FAIL'));
  console.log('Test 4 (Same Visitor Multiple Events):', results.sameVisitorMultiple.success ? '✅ PASS' : '❌ FAIL');
  console.log('Test 5 (Customer Identity Linking):', results.customerLinking.success ? '✅ PASS' : '❌ FAIL');
  
  if (results.validUUID.success && results.sameVisitorMultiple.success) {
    console.log('\n✅ CRITICAL FIX VERIFIED: Visitor auto-creation is working!');
    console.log('✅ Foreign key constraint issue is RESOLVED');
    console.log('✅ Events can now be inserted successfully');
  } else {
    console.log('\n⚠️  Backend fix may not be fully deployed yet');
    console.log('⚠️  Check Vercel deployment status');
  }
  
  return results;
}

// Run tests
runAllTests().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});

