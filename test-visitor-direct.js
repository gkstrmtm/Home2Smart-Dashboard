/**
 * Direct test: Try to insert a visitor and then immediately query it
 * This will help us understand if the insert is actually happening
 */

const API_URL = 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function testDirectVisitorInsert() {
  console.log('🔍 Direct Visitor Insert Test\n');
  console.log('='.repeat(60));
  
  const visitorId = generateUUID();
  const sessionId = generateUUID();
  
  console.log('\n📋 Test Details:');
  console.log('  Visitor ID:', visitorId);
  console.log('  Session ID:', sessionId);
  console.log('  Event Type: page_view');
  console.log('---\n');
  
  const event = {
    event_type: 'page_view',
    visitor_id: visitorId,
    session_id: sessionId,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test-direct',
    page_path: '/test-direct',
    referrer: '(direct)',
    user_agent: 'Mozilla/5.0 (test-direct)'
  };

  try {
    console.log('📤 Sending event (this should create visitor first)...\n');
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event)
    });

    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      data = { raw: responseText };
    }

    console.log('📥 Response:');
    console.log('  Status:', response.status);
    console.log('  Success:', data.ok);
    console.log('  Error:', data.error || 'None');
    console.log('  Details:', data.details || 'None');
    console.log('---\n');

    if (data.error) {
      console.log('❌ ERROR RECEIVED:\n');
      console.log('  Error:', data.error);
      console.log('  Details:', data.details);
      
      if (data.error.includes('foreign key constraint')) {
        console.log('\n🔍 ANALYSIS:');
        console.log('  The visitor insert is FAILING silently.');
        console.log('  The backend code is trying to insert an event without a visitor.');
        console.log('  This means the visitor insert either:');
        console.log('    1. Is not executing');
        console.log('    2. Is failing but error is not being returned');
        console.log('    3. Is succeeding but in wrong database');
        console.log('\n  SOLUTION:');
        console.log('  Check Vercel function logs for "[Track API]" messages.');
        console.log('  Look for:');
        console.log('    - "[Track API] Starting visitor upsert"');
        console.log('    - "[Track API] Visitor insert result: FAILED"');
        console.log('    - "[Track API] Error inserting visitor"');
        console.log('\n  If you see NONE of these messages, the new code is not deployed.');
        console.log('  If you see "FAILED", check the error details in logs.');
      } else if (data.error.includes('Failed to create visitor')) {
        console.log('\n✅ GOOD: Visitor creation error is being returned!');
        console.log('  Check details above for the specific error.');
      } else if (data.error.includes('Visitor record was not created')) {
        console.log('\n✅ GOOD: Visitor verification caught the issue!');
        console.log('  The visitor insert returned success but record does not exist.');
      }
    } else if (data.ok) {
      console.log('✅ SUCCESS!');
      console.log('  Event ID:', data.event_id);
      console.log('  Visitor was created successfully!');
    }

  } catch (error) {
    console.error('\n❌ Network Error:', error.message);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n💡 NEXT STEPS:');
  console.log('  1. Check Vercel function logs for "[Track API]" messages');
  console.log('  2. If no messages, the new code is not deployed');
  console.log('  3. If messages show "FAILED", check error details in logs');
  console.log('  4. Verify which database is being used (DB1 vs Main)');
}

testDirectVisitorInsert();

