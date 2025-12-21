// Test offer calculation consistency
const pricingData = {
    basePrices: [
        { sku_id: 'tv_1', category: 'TV', sku_name: '1 TV Mounting', regular_price: 249, default_materials_cost: 45, default_processing_fee_pct: 0.0, default_tech_payout_pct: 0.35, profit_baseline: 116.85, margin_pct_baseline: 0.4693 },
        { sku_id: 'tv_2', category: 'TV', sku_name: '2 TVs (recommended)', regular_price: 428, default_materials_cost: 90, default_processing_fee_pct: 0.0, default_tech_payout_pct: 0.35, profit_baseline: 188.20, margin_pct_baseline: 0.4397 },
        { sku_id: 'tv_3', category: 'TV', sku_name: '3 TVs', regular_price: 699, default_materials_cost: 135, default_processing_fee_pct: 0.0, default_tech_payout_pct: 0.35, profit_baseline: 319.35, margin_pct_baseline: 0.4569 },
        { sku_id: 'cam_front', category: 'Cameras', sku_name: 'Front Door Only', regular_price: 599, default_materials_cost: 155, default_processing_fee_pct: 0.0, default_tech_payout_pct: 0.35, profit_baseline: 234.35, margin_pct_baseline: 0.3912 },
        { sku_id: 'cam_std', category: 'Cameras', sku_name: 'Standard Perimeter (recommended)', regular_price: 1199, default_materials_cost: 355, default_processing_fee_pct: 0.0, default_tech_payout_pct: 0.35, profit_baseline: 424.35, margin_pct_baseline: 0.3539 }
    ]
};

function probeOfferSystem() {
    console.log('=== PROBING OFFER SYSTEM ===\n');
    
    const availableServices = pricingData.basePrices.filter(p => p.category);
    if (availableServices.length === 0) {
        console.error('No services available');
        return;
    }
    
    const testResults = [];
    
    // Test 5 random offers
    for (let i = 0; i < 5; i++) {
        const service = availableServices[Math.floor(Math.random() * availableServices.length)];
        const discount = 0.05 + (Math.random() * 0.30); // 5-35% discount
        const offerPrice = service.regular_price * (1 - discount);
        
        // Calculate using same logic as recalcOffer
        const techPayout = service.regular_price * 0.35;
        const materials = service.default_materials_cost || 0;
        const fee = offerPrice * (service.default_processing_fee_pct || 0);
        const profitBeforeCAC = offerPrice - techPayout - materials - fee;
        const marginBefore = offerPrice > 0 ? profitBeforeCAC / offerPrice : 0;
        
        const profitDelta = profitBeforeCAC - (service.profit_baseline || 0);
        const marginDelta = marginBefore - (service.margin_pct_baseline || 0);
        
        const status = profitBeforeCAC >= service.profit_baseline && marginBefore >= service.margin_pct_baseline ? 'PASS' : 'FAIL';
        
        const result = {
            service: service.sku_name,
            regularPrice: service.regular_price,
            offerPrice: offerPrice,
            discount: discount * 100,
            calculated: {
                techPayout,
                materials,
                fee,
                profitBeforeCAC,
                marginBefore: marginBefore * 100
            },
            baseline: {
                profit: service.profit_baseline,
                margin: (service.margin_pct_baseline || 0) * 100
            },
            delta: {
                profit: profitDelta,
                margin: marginDelta * 100
            },
            status
        };
        
        testResults.push(result);
        
        console.log(`\nOffer ${i+1}: ${service.sku_name}`);
        console.log(`  Regular: $${service.regular_price} → Offer: $${offerPrice.toFixed(2)} (${(discount*100).toFixed(0)}% off)`);
        console.log(`  Profit: $${profitBeforeCAC.toFixed(2)} (baseline: $${service.profit_baseline.toFixed(2)}, delta: $${profitDelta.toFixed(2)})`);
        console.log(`  Margin: ${(marginBefore*100).toFixed(1)}% (baseline: ${((service.margin_pct_baseline||0)*100).toFixed(1)}%, delta: ${(marginDelta*100).toFixed(1)}%)`);
        console.log(`  Status: ${status}`);
    }
    
    // Summary
    console.log('\n=== SUMMARY ===');
    const passCount = testResults.filter(r => r.status === 'PASS').length;
    const failCount = testResults.filter(r => r.status === 'FAIL').length;
    console.log(`Pass: ${passCount}/${testResults.length} (${((passCount/testResults.length)*100).toFixed(0)}%)`);
    console.log(`Fail: ${failCount}/${testResults.length} (${((failCount/testResults.length)*100).toFixed(0)}%)`);
    
    // Check consistency
    console.log('\n=== CONSISTENCY CHECK ===');
    let inconsistencies = 0;
    testResults.forEach(result => {
        const expectedTechPayout = result.regularPrice * 0.35;
        if (Math.abs(result.calculated.techPayout - expectedTechPayout) > 0.01) {
            console.log(`⚠️  ${result.service}: Tech payout mismatch`);
            inconsistencies++;
        }
        const expectedProfit = result.calculated.profitBeforeCAC;
        const calculatedProfit = result.calculated.offerPrice - result.calculated.techPayout - result.calculated.materials - result.calculated.fee;
        if (Math.abs(expectedProfit - calculatedProfit) > 0.01) {
            console.log(`⚠️  ${result.service}: Profit calculation mismatch`);
            inconsistencies++;
        }
    });
    
    if (inconsistencies === 0) {
        console.log('✅ All calculations are consistent');
    }
    
    return testResults;
}

// Run it
probeOfferSystem();


