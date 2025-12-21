/**
 * Test if we can query the visitors table directly
 * This helps verify if the table exists and is accessible
 */

const API_URL = 'https://h2s-backend.vercel.app/api/track';

async function testDirectQuery() {
  console.log('🔍 Testing if we can query visitors table via backend\n');
  
  // First, try to create a visitor by sending an event
  const visitorId = 'test-query-' + Date.now();
  const sessionId = 'test-session-' + Date.now();
  
  console.log('Attempting to create visitor:', visitorId);
  console.log('---\n');
  
  const testEvent = {
    event_type: 'page_view',
    visitor_id: visitorId, // This is NOT a valid UUID - should fail UUID validation
    session_id: sessionId,
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test'
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testEvent)
    });

    const data = await response.json();
    console.log('Response (invalid UUID):', JSON.stringify(data, null, 2));
    console.log('---\n');
    
    // Now try with valid UUID
    const validVisitorId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
    
    console.log('Attempting with valid UUID:', validVisitorId);
    const validEvent = {
      ...testEvent,
      visitor_id: validVisitorId,
      session_id: validVisitorId.replace(validVisitorId.substring(0, 8), 'session-')
    };
    
    const response2 = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validEvent)
    });

    const data2 = await response2.json();
    console.log('Response (valid UUID):', JSON.stringify(data2, null, 2));
    
    if (data2.error?.includes('visitor') || data2.error?.includes('Failed to create')) {
      console.log('\n🔍 ANALYSIS: Visitor creation is being attempted but failing');
      console.log('   Check backend logs for visitor insert errors');
    } else if (data2.error?.includes('foreign key')) {
      console.log('\n🔍 ANALYSIS: Visitor creation is not happening or failing silently');
      console.log('   The visitor record does not exist when event insert is attempted');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testDirectQuery();

