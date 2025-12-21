/**
 * Test which database the backend is actually using
 * This will help us verify if backend is connecting to the right database
 */

const API_URL = 'https://h2s-backend.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function testBackendDatabase() {
  console.log('🔍 Testing Which Database Backend Is Using\n');
  console.log('='.repeat(60));
  
  // First, test with the marker ID to see if backend can find it
  console.log('\n📋 Test 1: Check if backend can find test marker');
  console.log('  Marker ID: 00000000-0000-4000-8000-000000000999');
  console.log('  (You should have created this in SQL first)\n');
  
  const markerEvent = {
    event_type: 'page_view',
    visitor_id: '00000000-0000-4000-8000-000000000999', // Test marker
    session_id: generateUUID(),
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test'
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(markerEvent)
    });

    const data = await response.json();
    
    if (data.ok) {
      console.log('✅ SUCCESS: Backend found the marker!');
      console.log('   This means backend IS using the correct database.\n');
      console.log('   The visitor insert issue is something else.\n');
    } else {
      if (data.error?.includes('foreign key constraint')) {
        console.log('❌ FAILURE: Foreign key constraint error');
        console.log('   This means backend CANNOT find the marker visitor.');
        console.log('   Backend is likely using a DIFFERENT database.\n');
      } else {
        console.log('❌ FAILURE:', data.error);
      }
    }
  } catch (error) {
    console.error('Network error:', error.message);
  }
  
  // Test 2: Try a normal insert to see the actual error
  console.log('\n📋 Test 2: Try normal visitor insert');
  const normalEvent = {
    event_type: 'page_view',
    visitor_id: generateUUID(),
    session_id: generateUUID(),
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test'
  };

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(normalEvent)
    });

    const data = await response.json();
    console.log('\nResponse:', JSON.stringify(data, null, 2));
    
    if (data.hint) {
      console.log('\n✅ NEW CODE: Shows improved error messages');
    } else {
      console.log('\n❌ OLD CODE: Still running old error format');
    }
  } catch (error) {
    console.error('Network error:', error.message);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('\n💡 NEXT STEPS:');
  console.log('1. Run verify_backend_database.sql in Supabase to create marker');
  console.log('2. Run this test again to see if backend finds the marker');
  console.log('3. If backend finds marker → database connection is correct');
  console.log('4. If backend doesn\'t find marker → wrong database\n');
}

testBackendDatabase();

