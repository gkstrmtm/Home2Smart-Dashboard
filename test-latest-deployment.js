const URL = 'https://h2s-backend-g4jcqkeu1-tabari-ropers-projects-6f2e090b.vercel.app/api/track';

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

async function test() {
  console.log('Testing:', URL);
  
  const event = {
    event_type: 'page_view',
    visitor_id: generateUUID(),
    session_id: generateUUID(),
    occurred_at: new Date().toISOString(),
    page_url: 'https://home2smart.com/test',
    page_path: '/test'
  };

  try {
    const response = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event)
    });

    const text = await response.text();
    console.log('Status:', response.status);
    
    try {
      const data = JSON.parse(text);
      console.log('Response:', JSON.stringify(data, null, 2));
      
      if (data.hint) {
        console.log('\n✅ NEW CODE DEPLOYED!');
      }
      
      if (data.ok) {
        console.log('\n✅ SUCCESS!');
      }
    } catch (e) {
      console.log('Response:', text.substring(0, 300));
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

test();

