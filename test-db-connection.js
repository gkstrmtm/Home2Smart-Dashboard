/**
 * Test database connection and table access
 * This will help identify if the issue is with:
 * - Database connection
 * - Table existence
 * - Column names
 * - Permissions
 */

// This test requires direct database access, but we can infer from API responses
const API_URL = 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function testDatabaseAccess() {
  console.log('🔍 Testing Database Connection and Table Access\n');
  console.log('='.repeat(60));
  
  const visitorId = generateUUID();
  const sessionId = generateUUID();
  
  console.log('\n📋 Test Event:');
  console.log('  Visitor ID:', visitorId);
  console.log('  Session ID:', sessionId);
  console.log('  Event Type: page_view');
  console.log('---\n');
  
  const event = {
    event_type: 'page_view',
    visitor_id: visitorId,
    session_id: sessionId,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test',
    referrer: '(direct)',
    user_agent: 'Mozilla/5.0 (test)'
  };

  try {
    console.log('📤 Sending request to:', API_URL);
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

    console.log('\n📥 Response:');
    console.log('  Status:', response.status, response.statusText);
    console.log('  Body:', JSON.stringify(data, null, 2));
    console.log('---\n');

    // Analyze the error
    if (data.error) {
      console.log('🔍 ERROR ANALYSIS:\n');
      
      if (data.error.includes('foreign key constraint')) {
        console.log('❌ FOREIGN KEY VIOLATION');
        console.log('   Meaning: Visitor record does not exist when event insert is attempted');
        console.log('   Possible causes:');
        console.log('   1. Visitor insert is failing silently');
        console.log('   2. Visitor insert is not executing');
        console.log('   3. Database connection issue (wrong database)');
        console.log('   4. Table name mismatch');
        console.log('   5. Column name mismatch');
        console.log('   6. Permissions issue');
        console.log('\n   Next steps:');
        console.log('   - Check Vercel function logs for "[Track API]" messages');
        console.log('   - Verify table exists: h2s_tracking_visitors');
        console.log('   - Verify columns exist: visitor_id, first_seen_at, last_seen_at');
        console.log('   - Check if database connection is using correct Supabase project');
      } else if (data.error.includes('Failed to create visitor')) {
        console.log('✅ Visitor creation attempted but failed');
        console.log('   Check error details above for specific database error');
      } else if (data.error.includes('Failed to verify visitor')) {
        console.log('✅ Visitor creation succeeded but verification failed');
        console.log('   This suggests a database connection or query issue');
      } else if (data.error.includes('Visitor record was not created')) {
        console.log('✅ Visitor verification caught the issue');
        console.log('   Visitor insert returned success but record does not exist');
      } else {
        console.log('❓ Unknown error:', data.error);
      }
      
      if (data.details) {
        console.log('\n   Error Details:', data.details);
      }
      
      if (data.hint) {
        console.log('\n   Hint:', data.hint);
      }
    } else if (data.ok) {
      console.log('✅ SUCCESS! Event and visitor created successfully');
      console.log('   Event ID:', data.event_id);
    }

  } catch (error) {
    console.error('\n❌ Network Error:', error.message);
  }
  
  console.log('\n' + '='.repeat(60));
}

testDatabaseAccess();

