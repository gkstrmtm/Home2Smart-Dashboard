// Test script for forecast extraction API
const API_URL = process.env.API_URL || 'https://backend-fsp3l71ar-tabari-ropers-projects-6f2e090b.vercel.app/api/v1';

const testScenario = `Yeah, we're spending about $20 a day on ads, have three creatives running, a TV mounting and camera mounting jobs in Greenville, South Carolina. Let's get an idea of it. We have technicians on standby. However, we are looking to acquire the first customers.`;

async function testExtraction() {
    console.log('Testing forecast extraction...\n');
    console.log('Input text:');
    console.log(testScenario);
    console.log('\n' + '='.repeat(80) + '\n');
    
    try {
        const response = await fetch(`${API_URL}?action=parseForecast`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                text: testScenario,
                context: {
                    location: null,
                    previousInputs: null
                }
            })
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Error:', response.status, response.statusText);
            console.error('Response:', errorText);
            return;
        }
        
        const data = await response.json();
        
        console.log('✅ Response received:\n');
        console.log(JSON.stringify(data, null, 2));
        console.log('\n' + '='.repeat(80) + '\n');
        
        // Verify location extraction
        const extracted = data.result?.extracted || data.extracted || {};
        if (extracted.market) {
            const location = extracted.market;
            console.log(`📍 Extracted location: "${location}"`);
            
            if (location.includes('South Carolina')) {
                console.log('✅ PASS: Location correctly includes "South Carolina"');
            } else if (location.includes('TX') || location.includes('Texas')) {
                console.log('❌ FAIL: Location incorrectly shows TX/Texas instead of South Carolina');
                console.log(`   Expected: "Greenville, South Carolina"`);
                console.log(`   Got: "${location}"`);
            } else {
                console.log('⚠️  WARNING: Location format unexpected');
                console.log(`   Expected: "Greenville, South Carolina"`);
                console.log(`   Got: "${location}"`);
            }
        } else {
            console.log('❌ FAIL: No location extracted');
        }
        
        // Verify other metrics
        console.log('\n📊 Other extracted metrics:');
        if (extracted.dailyAdSpend) {
            console.log(`   ✅ Daily Ad Spend: $${extracted.dailyAdSpend}/day`);
        }
        if (extracted.creatives) {
            console.log(`   ✅ Creatives: ${extracted.creatives}`);
        }
        if (extracted.services?.length > 0) {
            console.log(`   ✅ Services: ${extracted.services.join(', ')}`);
        }
        if (extracted.techs) {
            console.log(`   ✅ Techs: ${extracted.techs}`);
        }
        
    } catch (error) {
        console.error('❌ Request failed:', error.message);
        if (error.cause) {
            console.error('   Cause:', error.cause);
        }
    }
}

testExtraction();

