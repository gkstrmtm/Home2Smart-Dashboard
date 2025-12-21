/**
 * Live test of tracking endpoint - simulates what the global header does
 */
const API_URL = 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function testTracking() {
  console.log('🔍 Live Tracking Test\n');
  console.log('='.repeat(60));
  
  const visitorId = generateUUID();
  const sessionId = generateUUID();
  
  console.log('\n📋 Simulating Global Header Request:');
  console.log('  Visitor ID:', visitorId);
  console.log('  Session ID:', sessionId);
  console.log('  Event Type: page_view');
  console.log('---\n');
  
  // Simulate exactly what the global header sends
  const payload = {
    event_type: 'page_view',
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/dashboard',
    page_path: '/dashboard',
    referrer: '(direct)',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    visitor_id: visitorId,
    session_id: sessionId,
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    utm_term: null,
    utm_content: null
  };

  try {
    console.log('📤 Sending to:', API_URL);
    console.log('Payload:', JSON.stringify(payload, null, 2));
    console.log('---\n');
    
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    console.log('📥 Response:');
    console.log('  Status:', response.status, response.statusText);
    console.log('  Headers:', Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log('  Raw Body:', responseText);
    console.log('---\n');

    let data;
    try {
      data = JSON.parse(responseText);
      console.log('📊 Parsed Response:');
      console.log(JSON.stringify(data, null, 2));
    } catch (e) {
      console.log('❌ Response is not JSON');
      data = { raw: responseText };
    }

    if (response.ok && data.ok) {
      console.log('\n✅ SUCCESS!');
      console.log('  Event ID:', data.event_id);
      console.log('  Visitor was created successfully!');
    } else {
      console.log('\n❌ FAILURE:');
      console.log('  Error:', data.error || 'Unknown error');
      console.log('  Details:', data.details || 'None');
      
      if (data.hint) {
        console.log('  Hint:', data.hint);
      }
      
      if (data.visitor_id) {
        console.log('  Visitor ID (truncated):', data.visitor_id);
      }
      
      // Check for specific error types
      if (data.error?.includes('foreign key constraint')) {
        console.log('\n🔍 ANALYSIS:');
        console.log('  Visitor insert is FAILING.');
        console.log('  The visitor record does not exist when event insert is attempted.');
        console.log('  Check Vercel logs for "[Track API]" messages to see why.');
      } else if (data.error?.includes('Visitor record does not exist')) {
        console.log('\n🔍 ANALYSIS:');
        console.log('  ✅ New code is deployed!');
        console.log('  Visitor insert failed - check error details above.');
      } else if (data.error?.includes('Failed to create visitor')) {
        console.log('\n🔍 ANALYSIS:');
        console.log('  ✅ Visitor creation error is being returned!');
        console.log('  Check details above for the specific error.');
      }
    }

  } catch (error) {
    console.error('\n❌ Network Error:', error.message);
    console.error('Stack:', error.stack);
  }
  
  console.log('\n' + '='.repeat(60));
}

testTracking();

