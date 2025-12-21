/**
 * Test if backend is using the correct Supabase URL
 * Expected: https://ulbzmgmxrqyipclrbohi.supabase.co
 */

const EXPECTED_SUPABASE_URL = 'https://ulbzmgmxrqyipclrbohi.supabase.co';
const API_URL = 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function testBackendSupabaseURL() {
  console.log('🔍 Testing Backend Supabase Configuration\n');
  console.log('='.repeat(60));
  console.log(`\nExpected Supabase URL: ${EXPECTED_SUPABASE_URL}`);
  console.log(`Backend API: ${API_URL}\n`);
  console.log('='.repeat(60));
  
  // Test 1: Try to insert a visitor (this will fail if wrong database)
  console.log('\n📋 Test: Try visitor insert');
  console.log('If backend is using the correct Supabase URL,');
  console.log('and tables exist there, this should work.\n');
  
  const visitorId = generateUUID();
  const event = {
    event_type: 'page_view',
    visitor_id: visitorId,
    session_id: generateUUID(),
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test',
    referrer: '(direct)',
    user_agent: 'Mozilla/5.0 (test)'
  };

  try {
    console.log('📤 Sending request...');
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event)
    });

    const data = await response.json();
    
    console.log('\n📥 Response:');
    console.log(`  Status: ${response.status}`);
    console.log(`  Success: ${data.ok}`);
    console.log(`  Error: ${data.error || 'None'}`);
    
    if (data.hint) {
      console.log(`  Hint: ${data.hint}`);
      console.log('\n✅ NEW CODE: Backend is running updated code');
    } else {
      console.log('\n❌ OLD CODE: Backend is still running old code');
    }
    
    if (data.ok) {
      console.log('\n✅ SUCCESS! Visitor and event created successfully!');
      console.log('   This means:');
      console.log('   1. Backend is using the correct Supabase URL');
      console.log('   2. Tables exist in that project');
      console.log('   3. Service key has correct permissions');
    } else {
      console.log('\n❌ FAILURE:');
      
      if (data.error?.includes('foreign key constraint')) {
        console.log('   Error: Foreign key constraint violation');
        console.log('   This means:');
        console.log('   - Visitor insert is FAILING');
        console.log('   - Backend might be using WRONG Supabase project');
        console.log('   - OR tables don\'t exist in the project backend is using');
        console.log('\n   💡 Check Vercel environment variables:');
        console.log('      SUPABASE_URL should be:', EXPECTED_SUPABASE_URL);
      } else if (data.error?.includes('Visitor record does not exist')) {
        console.log('   Error: Visitor record does not exist');
        console.log('   This means:');
        console.log('   - Backend tried to create visitor but it failed');
        console.log('   - Check Vercel logs for "[Track API]" messages');
        console.log('   - Look for visitor insert error details');
      } else {
        console.log('   Error:', data.error);
      }
    }
    
  } catch (error) {
    console.error('\n❌ Network Error:', error.message);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n💡 NEXT STEPS:');
  console.log('1. Verify in Vercel: SUPABASE_URL =', EXPECTED_SUPABASE_URL);
  console.log('2. Verify in Vercel: SUPABASE_SERVICE_KEY = service_role key (not anon)');
  console.log('3. Run verify_supabase_project.sql in Supabase SQL Editor');
  console.log('4. Check Vercel function logs for "[Track API]" messages\n');
}

testBackendSupabaseURL();

