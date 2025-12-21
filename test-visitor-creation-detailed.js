/**
 * Detailed Visitor Creation Test
 * Tests visitor creation step-by-step to identify the exact failure point
 */

const API_URL = 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function testVisitorCreation() {
  console.log('🔍 Detailed Visitor Creation Test\n');
  
  const visitorId = generateUUID();
  const sessionId = generateUUID();
  
  console.log('Visitor ID:', visitorId);
  console.log('Session ID:', sessionId);
  console.log('---\n');
  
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
    utm_campaign: 'detailed_test'
  };

  console.log('Sending event to:', API_URL);
  console.log('Event data:', JSON.stringify(testEvent, null, 2));
  console.log('---\n');

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testEvent)
    });

    console.log('Response Status:', response.status, response.statusText);
    console.log('Response Headers:', Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log('Response Body (raw):', responseText);
    console.log('---\n');

    let data;
    try {
      data = JSON.parse(responseText);
      console.log('Response Body (parsed):', JSON.stringify(data, null, 2));
    } catch (e) {
      console.log('Response is not JSON');
      data = { raw: responseText };
    }

    if (response.ok && data.ok) {
      console.log('\n✅ SUCCESS: Event inserted successfully!');
      console.log('✅ Event ID:', data.event_id);
      console.log('✅ Visitor was created/updated successfully');
      return { success: true, data };
    } else {
      console.log('\n❌ FAILURE: Event insertion failed');
      console.log('Status:', response.status);
      console.log('Error:', data.error || 'Unknown error');
      
      if (data.details) {
        console.log('\nError Details:');
        console.log(JSON.stringify(data.details, null, 2));
      }
      
      if (data.hint) {
        console.log('\nHint:', data.hint);
      }
      
      // Check for specific error types
      if (data.error?.includes('foreign key constraint')) {
        console.log('\n🔍 ANALYSIS: Foreign key constraint violation');
        console.log('   This means:');
        console.log('   1. Visitor creation failed OR');
        console.log('   2. Visitor table doesn\'t exist OR');
        console.log('   3. Database connection issue');
        console.log('\n   Check backend logs for visitor upsert errors');
      }
      
      if (data.error?.includes('Failed to check visitor')) {
        console.log('\n🔍 ANALYSIS: Visitor check failed');
        console.log('   This means: Database connection or table access issue');
      }
      
      if (data.error?.includes('Failed to create visitor')) {
        console.log('\n🔍 ANALYSIS: Visitor creation failed');
        console.log('   Check error details above for specific database error');
      }
      
      return { success: false, data };
    }
  } catch (error) {
    console.log('\n❌ NETWORK ERROR:', error.message);
    console.log('Stack:', error.stack);
    return { success: false, error: error.message };
  }
}

testVisitorCreation().then(result => {
  console.log('\n' + '='.repeat(60));
  console.log('Test Result:', result.success ? '✅ PASS' : '❌ FAIL');
  process.exit(result.success ? 0 : 1);
}).catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});

