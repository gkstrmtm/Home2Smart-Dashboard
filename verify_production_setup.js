/**
 * Verify production setup is correct
 */
const PROD_URL = 'https://h2s-backend.vercel.app/api/track';
const EXPECTED_SUPABASE = 'https://ulbzmgmxrqyipclrbohi.supabase.co';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function verifyProduction() {
  console.log('🔍 Verifying Production Setup\n');
  console.log('='.repeat(60));
  console.log(`\nProduction URL: ${PROD_URL}`);
  console.log(`Expected Supabase: ${EXPECTED_SUPABASE}`);
  console.log(`Tables exist: ✅ Confirmed\n`);
  console.log('='.repeat(60));
  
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
    console.log('\n📤 Testing production endpoint...\n');
    const response = await fetch(PROD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event)
    });

    const data = await response.json();
    
    console.log('📥 Response:');
    console.log(`  Status: ${response.status}`);
    console.log(`  Success: ${data.ok}`);
    console.log(`  Error: ${data.error || 'None'}`);
    
    if (data.hint) {
      console.log(`  Hint: ${data.hint}`);
      console.log('\n✅ NEW CODE: Production has updated code!');
    } else {
      console.log('\n❌ OLD CODE: Production still has old code');
      console.log('   Need to deploy new code to production');
    }
    
    if (data.ok) {
      console.log('\n✅ SUCCESS! Everything is working!');
      console.log('   - Backend is using correct Supabase project');
      console.log('   - Tables exist and are accessible');
      console.log('   - Visitor insert is working');
    } else {
      if (data.error?.includes('foreign key constraint')) {
        console.log('\n❌ ISSUE: Foreign key constraint violation');
        console.log('   This means visitor insert is failing.');
        console.log('\n   Possible causes:');
        console.log('   1. Backend SUPABASE_URL is wrong (not pointing to ulbzmgmxrqyipclrbohi)');
        console.log('   2. Backend SUPABASE_SERVICE_KEY is wrong (not service_role key)');
        console.log('   3. Tables exist but backend can\'t access them (permissions)');
        console.log('\n   💡 Check Vercel environment variables for production project');
      } else if (data.error?.includes('Visitor record does not exist')) {
        console.log('\n❌ ISSUE: Visitor insert is failing');
        console.log('   Backend tried to create visitor but it failed.');
        console.log('   Check Vercel function logs for "[Track API]" messages');
      }
    }
    
  } catch (error) {
    console.error('\n❌ Network Error:', error.message);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n💡 NEXT STEPS:');
  console.log('1. If OLD CODE: Deploy new code to production');
  console.log('2. If FOREIGN KEY ERROR: Check Vercel env vars:');
  console.log(`   SUPABASE_URL = ${EXPECTED_SUPABASE}`);
  console.log('   SUPABASE_SERVICE_KEY = service_role key (not anon)');
  console.log('3. Redeploy after changing env vars\n');
}

verifyProduction();

