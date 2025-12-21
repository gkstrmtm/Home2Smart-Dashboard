// PHASE 1: Prove what deployment is serving the request
const BACKEND_URL = 'https://h2s-backend.vercel.app/api/track';

async function diagnose() {
  console.log('🔍 PHASE 1: PROVING WHAT DEPLOYMENT IS SERVING\n');
  console.log('='.repeat(60));
  console.log('URL being called:', BACKEND_URL);
  console.log('='.repeat(60) + '\n');

  try {
    const response = await fetch(BACKEND_URL, {
      method: 'GET',
      headers: {
        'User-Agent': 'H2S-Diagnostic/1.0'
      }
    });

    console.log('📋 RESPONSE HEADERS:');
    console.log('Status:', response.status);
    console.log('Status Text:', response.statusText);
    console.log('');
    
    const headers = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });
    
    console.log('All Headers:');
    Object.entries(headers).forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });
    console.log('');

    // Check for Vercel-specific headers
    const vercelHeaders = {
      'x-vercel-id': headers['x-vercel-id'] || 'NOT FOUND',
      'x-vercel-deployment-url': headers['x-vercel-deployment-url'] || 'NOT FOUND',
      'x-vercel-cache': headers['x-vercel-cache'] || 'NOT FOUND',
      'server': headers['server'] || 'NOT FOUND'
    };

    console.log('📋 VERCEL-SPECIFIC HEADERS:');
    Object.entries(vercelHeaders).forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });
    console.log('');

    const responseText = await response.text();
    console.log('📋 RESPONSE BODY:');
    console.log('Length:', responseText.length);
    console.log('Preview (first 500 chars):');
    console.log(responseText.substring(0, 500));
    console.log('');

    // Try to parse as JSON
    let jsonData = null;
    try {
      jsonData = JSON.parse(responseText);
      console.log('✅ Response is valid JSON:');
      console.log(JSON.stringify(jsonData, null, 2));
    } catch (e) {
      console.log('❌ Response is NOT JSON (likely HTML 404 page)');
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 DIAGNOSIS:');
    
    if (response.status === 404) {
      console.log('❌ 404 NOT FOUND');
      console.log('   This means:');
      console.log('   1. Route does not exist in deployed build');
      console.log('   2. OR Root Directory is wrong');
      console.log('   3. OR Wrong Vercel project');
      console.log('   4. OR Route file not included in build');
    } else if (response.status === 200 && jsonData) {
      console.log('✅ Route exists and responds correctly');
      if (jsonData.route) {
        console.log('   Route confirmed:', jsonData.route);
      }
      if (jsonData.commit) {
        console.log('   Git commit:', jsonData.commit);
      }
    } else {
      console.log('⚠️  Unexpected response');
      console.log('   Status:', response.status);
    }

    // Check if it's hitting the right project
    if (vercelHeaders['x-vercel-id'] !== 'NOT FOUND') {
      console.log('\n✅ Vercel deployment ID found:', vercelHeaders['x-vercel-id']);
      console.log('   This confirms request is hitting Vercel');
    }

  } catch (error) {
    console.error('❌ Network Error:', error.message);
    console.error('   This could mean:');
    console.error('   - Domain does not exist');
    console.error('   - DNS issue');
    console.error('   - Network connectivity problem');
  }
}

diagnose().catch(console.error);

