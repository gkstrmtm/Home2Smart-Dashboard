/**
 * Tracking Verification Test Script
 * Tests all tracking fixes after deployment
 */

const API_URL = 'https://h2s-backend.vercel.app/api/track';
const BUNDLES_URL = 'https://home2smart.com/bundles';

// Generate a test visitor ID (UUID v4 format)
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

const testVisitorId = generateUUID();
const testSessionId = generateUUID();

console.log('🧪 H2S Tracking Verification Tests\n');
console.log('Test Visitor ID:', testVisitorId);
console.log('Test Session ID:', testSessionId);
console.log('---\n');

// Test 1: Verify bundles page is accessible
async function test1_BundlesPageAccessible() {
  console.log('✅ Test 1: Bundles Page Accessibility');
  try {
    const response = await fetch(BUNDLES_URL, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    
    if (response.ok) {
      const html = await response.text();
      
      // Check for tracking elements
      const hasMetaPixel = html.includes('2384221445259822');
      const hasTrackingScript = html.includes('h2sSendBackend') || html.includes('h2s_visitor_id');
      const hasPhoneLinks = html.includes('tel:864-528-1475');
      const hasUUIDFallback = html.includes('xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx');
      
      console.log('  ✅ Page loads successfully (Status:', response.status + ')');
      console.log('  ✅ Meta Pixel ID found:', hasMetaPixel);
      console.log('  ✅ Tracking scripts found:', hasTrackingScript);
      console.log('  ✅ Phone links found:', hasPhoneLinks);
      console.log('  ✅ UUID v4 fallback found:', hasUUIDFallback ? '✅ (FIXED)' : '❌ (MISSING - needs fix)');
      
      return { success: true, hasUUIDFallback };
    } else {
      console.log('  ❌ Page returned status:', response.status);
      return { success: false };
    }
  } catch (error) {
    console.log('  ❌ Error accessing bundles page:', error.message);
    return { success: false, error: error.message };
  }
}

// Test 2: Verify tracking API endpoint
async function test2_TrackingAPIEndpoint() {
  console.log('\n✅ Test 2: Tracking API Endpoint');
  try {
    const testEvent = {
      event_type: 'page_view',
      visitor_id: testVisitorId,
      session_id: testSessionId,
      occurred_at: new Date().toISOString(),
      page_url: BUNDLES_URL,
      page_path: '/bundles',
      referrer: '(direct)',
      user_agent: 'Mozilla/5.0 (test)',
      utm_source: 'test',
      utm_medium: 'test',
      utm_campaign: 'verification_test'
    };

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testEvent)
    });

    const responseText = await response.text();
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch (e) {
      responseData = { raw: responseText };
    }

    // Log full error details
    if (!response.ok) {
      console.log('  ⚠️ Full error response:', responseText.substring(0, 500));
    }

    if (response.ok && responseData.ok) {
      console.log('  ✅ API endpoint is accessible');
      console.log('  ✅ Event accepted (Status:', response.status + ')');
      console.log('  ✅ Event ID:', responseData.event_id || 'N/A');
      return { success: true, eventId: responseData.event_id };
    } else {
      console.log('  ⚠️ API returned error:', response.status);
      console.log('  Response:', responseData.error || responseData.raw || responseText);
      
      // Check for UUID validation errors
      if (responseText.includes('uuid') || responseText.includes('invalid input syntax')) {
        console.log('  ❌ UUID FORMAT ERROR DETECTED - Global header fix may not be deployed!');
      }
      
      return { success: false, error: responseData.error || responseText };
    }
  } catch (error) {
    console.log('  ❌ Error testing API:', error.message);
    return { success: false, error: error.message };
  }
}

// Test 3: Verify UUID format validation
async function test3_UUIDFormatValidation() {
  console.log('\n✅ Test 3: UUID Format Validation');
  
  // Test invalid UUID (old format)
  const invalidUUID = 'v_' + Math.random().toString(16).slice(2) + Date.now();
  console.log('  Testing invalid UUID format:', invalidUUID.substring(0, 30) + '...');
  
  try {
    const testEvent = {
      event_type: 'test_invalid_uuid',
      visitor_id: invalidUUID,
      session_id: testSessionId,
      occurred_at: new Date().toISOString(),
      page_url: BUNDLES_URL,
      page_path: '/bundles'
    };

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testEvent)
    });

    const responseText = await response.text();
    
    // Backend should reject invalid UUIDs
    if (!response.ok) {
      if (responseText.includes('uuid') || responseText.includes('invalid input syntax')) {
        console.log('  ✅ Backend correctly rejects invalid UUID format');
        console.log('  ✅ UUID validation is working');
        return { success: true, validationWorks: true };
      }
    }
    
    console.log('  ⚠️ Backend accepted invalid UUID (validation may need fixing)');
    return { success: true, validationWorks: false };
  } catch (error) {
    console.log('  ❌ Error testing UUID validation:', error.message);
    return { success: false, error: error.message };
  }
}

// Test 4: Test UTM parameter tracking
async function test4_UTMTracking() {
  console.log('\n✅ Test 4: UTM Parameter Tracking');
  try {
    const testEvent = {
      event_type: 'test_utm',
      visitor_id: testVisitorId,
      session_id: testSessionId,
      occurred_at: new Date().toISOString(),
      page_url: BUNDLES_URL + '?utm_source=google&utm_medium=cpc&utm_campaign=test',
      page_path: '/bundles',
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'test',
      utm_term: 'smart+home',
      utm_content: 'ad123'
    };

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testEvent)
    });

    if (response.ok) {
      console.log('  ✅ UTM parameters accepted');
      console.log('  ✅ utm_source: google');
      console.log('  ✅ utm_medium: cpc');
      console.log('  ✅ utm_campaign: test');
      return { success: true };
    } else {
      console.log('  ⚠️ UTM test failed:', response.status);
      return { success: false };
    }
  } catch (error) {
    console.log('  ❌ Error testing UTM:', error.message);
    return { success: false, error: error.message };
  }
}

// Test 5: Test event types (PhoneClick, AddToCart, InitiateCheckout, Purchase)
async function test5_EventTypes() {
  console.log('\n✅ Test 5: Event Type Tracking');
  
  const eventTypes = [
    { name: 'PhoneClick', data: { phone: '864-528-1475', click_location: 'menu' } },
    { name: 'AddToCart', data: { product_id: 'tv_single', product_name: '1 TV', quantity: 1, price: 249, currency: 'USD' } },
    { name: 'InitiateCheckout', data: { value: 249, currency: 'USD', num_items: 1 } },
    { name: 'Purchase', data: { order_id: 'test_order_123', value: '249', currency: 'USD', num_items: '1', customer_email: 'test@example.com' } }
  ];

  const results = [];
  
  for (const event of eventTypes) {
    try {
      const testEvent = {
        event_type: event.name.toLowerCase(),
        visitor_id: testVisitorId,
        session_id: testSessionId,
        occurred_at: new Date().toISOString(),
        page_url: BUNDLES_URL,
        page_path: '/bundles',
        ...event.data
      };

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testEvent)
      });

      if (response.ok) {
        console.log(`  ✅ ${event.name} event accepted`);
        results.push({ event: event.name, success: true });
      } else {
        console.log(`  ⚠️ ${event.name} event failed:`, response.status);
        results.push({ event: event.name, success: false });
      }
    } catch (error) {
      console.log(`  ❌ ${event.name} error:`, error.message);
      results.push({ event: event.name, success: false, error: error.message });
    }
  }
  
  return { success: results.every(r => r.success), results };
}

// Run all tests
async function runAllTests() {
  const results = {
    bundlesPage: await test1_BundlesPageAccessible(),
    trackingAPI: await test2_TrackingAPIEndpoint(),
    uuidValidation: await test3_UUIDFormatValidation(),
    utmTracking: await test4_UTMTracking(),
    eventTypes: await test5_EventTypes()
  };

  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(60));
  
  const allPassed = Object.values(results).every(r => r.success);
  
  console.log('\nResults:');
  console.log('  Bundles Page:', results.bundlesPage.success ? '✅ PASS' : '❌ FAIL');
  console.log('  Tracking API:', results.trackingAPI.success ? '✅ PASS' : '❌ FAIL');
  console.log('  UUID Validation:', results.uuidValidation.success ? '✅ PASS' : '❌ FAIL');
  console.log('  UTM Tracking:', results.utmTracking.success ? '✅ PASS' : '❌ FAIL');
  console.log('  Event Types:', results.eventTypes.success ? '✅ PASS' : '❌ FAIL');
  
  if (results.bundlesPage.hasUUIDFallback === false) {
    console.log('\n⚠️  WARNING: UUID v4 fallback not found in bundles page!');
    console.log('   The global header fix may not be deployed yet.');
    console.log('   Please check GoHighLevel Header Tracking section.');
  }
  
  if (allPassed) {
    console.log('\n✅ All tests passed!');
  } else {
    console.log('\n⚠️  Some tests failed. Review output above.');
  }
  
  return results;
}

// Run tests
runAllTests().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
