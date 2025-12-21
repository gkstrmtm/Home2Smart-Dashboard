/**
 * Test the deployment URL directly
 */
const DEPLOYMENT_URL = 'https://h2s-backend-m45cg1pg1-tabari-ropers-projects-6f2e090b.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function test() {
  console.log('Testing deployment URL:', DEPLOYMENT_URL);
  console.log('='.repeat(60));
  
  const event = {
    event_type: 'page_view',
    visitor_id: generateUUID(),
    session_id: generateUUID(),
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test'
  };

  try {
    const response = await fetch(DEPLOYMENT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event)
    });

    const text = await response.text();
    console.log('\nStatus:', response.status);
    console.log('Response:', text.substring(0, 300));
    
    if (response.status === 404) {
      console.log('\n❌ 404 - Route not found');
      console.log('The /api/track route might not be deployed correctly');
      return;
    }
    
    try {
      const data = JSON.parse(text);
      console.log('\n✅ Got JSON response:');
      console.log(JSON.stringify(data, null, 2));
      
      if (data.hint) {
        console.log('\n✅ NEW CODE IS DEPLOYED!');
      }
      
      if (data.ok) {
        console.log('\n✅ SUCCESS! Everything works!');
      } else {
        console.log('\n❌ Error:', data.error);
      }
    } catch (e) {
      console.log('\nResponse is not JSON');
    }
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

test();

