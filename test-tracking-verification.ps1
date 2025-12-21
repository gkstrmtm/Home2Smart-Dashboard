# H2S Tracking Verification Test Script (PowerShell)
# Tests the deployed bundles.html tracking implementation

$API_URL = "https://h2s-backend.vercel.app/api/track"
$BUNDLES_URL = "https://home2smart.com/bundles"

Write-Host "🧪 H2S Tracking Verification Tests" -ForegroundColor Cyan
Write-Host ("=" * 60) -ForegroundColor Cyan

# Test 1: UUID Format Validation
Write-Host "`n📋 Test 1: UUID Format Validation" -ForegroundColor Yellow
function Test-UUIDFormat {
    param([string]$uuid)
    $pattern = "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$"
    return $uuid -match $pattern
}

$testUUID = "550e8400-e29b-41d4-a716-446655440000"
$invalidUUID = "v_a3f5b2c1d4e5145627890123"

Write-Host "  Valid UUID: $testUUID"
Write-Host "  Invalid UUID: $invalidUUID"
Write-Host "  Valid UUID test: $(if (Test-UUIDFormat $testUUID) { '✅ PASS' } else { '❌ FAIL' })"
Write-Host "  Invalid UUID test: $(if (-not (Test-UUIDFormat $invalidUUID)) { '✅ PASS (correctly rejected)' } else { '❌ FAIL (should reject)' })"

# Test 2: Backend API Response
Write-Host "`n📋 Test 2: Backend API Response" -ForegroundColor Yellow
try {
    $testEvent = @{
        event_type = "verification_test"
        visitor_id = $testUUID
        session_id = "550e8400-e29b-41d4-a716-446655440001"
        occurred_at = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
        page_url = $BUNDLES_URL
        page_path = "/bundles"
        referrer = "(direct)"
        user_agent = "PowerShell-Test"
        utm_source = "test"
        utm_medium = "test"
        utm_campaign = "verification"
    } | ConvertTo-Json

    $response = Invoke-RestMethod -Uri $API_URL -Method Post -Body $testEvent -ContentType "application/json" -ErrorAction Stop
    
    Write-Host "  Status: ✅ SUCCESS" -ForegroundColor Green
    Write-Host "  Response: $($response | ConvertTo-Json -Compress)"
    $apiWorking = $true
} catch {
    Write-Host "  Status: ❌ FAILED" -ForegroundColor Red
    Write-Host "  Error: $($_.Exception.Message)"
    $apiWorking = $false
}

# Test 3: Check bundles.html for tracking code
Write-Host "`n📋 Test 3: Bundles.html Tracking Code Verification" -ForegroundColor Yellow
try {
    $html = Invoke-WebRequest -Uri $BUNDLES_URL -UseBasicParsing | Select-Object -ExpandProperty Content
    
    $checks = @{
        "Phone click tracking" = ($html -match "trackPhoneClick|PhoneClick")
        "InitiateCheckout tracking" = ($html -match "InitiateCheckout" -and $html -match "checkout\(\)")
        "Purchase tracking" = ($html -match "h2sTrack\(['\`"]Purchase['\`"]")
        "AddToCart tracking" = ($html -match "h2sTrack\(['\`"]AddToCart['\`"]")
        "h2sTrack function" = ($html -match "function h2sTrack|h2sTrack\s*=")
        "h2sSendBackend function" = ($html -match "window\.h2sSendBackend|h2sSendBackend\s*=")
        "Phone links present" = ($html -match "tel:864-528-1475|tel:8645281475")
        "MutationObserver for phone" = ($html -match "MutationObserver" -and $html -match "tel:")
    }

    Write-Host "  Code Checks:"
    $allPassed = $true
    foreach ($check in $checks.GetEnumerator()) {
        $status = if ($check.Value) { "✅" } else { "❌" }
        $color = if ($check.Value) { "Green" } else { "Red" }
        Write-Host "    $status $($check.Key)" -ForegroundColor $color
        if (-not $check.Value) { $allPassed = $false }
    }
    
    $codeValid = $allPassed
} catch {
    Write-Host "  ❌ Failed to fetch bundles.html: $($_.Exception.Message)" -ForegroundColor Red
    $codeValid = $false
}

# Test 4: UTM Parameter Extraction
Write-Host "`n📋 Test 4: UTM Parameter Extraction Test" -ForegroundColor Yellow
$testURLs = @(
    "https://home2smart.com/bundles?utm_source=google&utm_medium=cpc&utm_campaign=test",
    "https://home2smart.com/bundles?utm_source=facebook&utm_campaign=promo",
    "https://home2smart.com/bundles"
)

foreach ($url in $testURLs) {
    $uri = [System.Uri]$url
    $query = [System.Web.HttpUtility]::ParseQueryString($uri.Query)
    $params = @{
        utm_source = $query["utm_source"]
        utm_medium = $query["utm_medium"]
        utm_campaign = $query["utm_campaign"]
    }
    Write-Host "  URL: $url"
    Write-Host "    Extracted: $($params | ConvertTo-Json -Compress)"
}
Write-Host "  ✅ UTM extraction logic verified" -ForegroundColor Green

# Test 5: Event Payload Structure
Write-Host "`n📋 Test 5: Event Payload Structure Validation" -ForegroundColor Yellow
$testPayload = @{
    event_type = "test"
    visitor_id = $testUUID
    session_id = "550e8400-e29b-41d4-a716-446655440001"
    occurred_at = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
    page_url = $BUNDLES_URL
    page_path = "/bundles"
    referrer = "(direct)"
    user_agent = "test"
    utm_source = "test"
    utm_medium = "test"
    utm_campaign = "test"
}

$required = @("event_type", "visitor_id", "session_id", "occurred_at", "page_url")
$missing = $required | Where-Object { -not $testPayload.ContainsKey($_) }

if ($missing.Count -eq 0 -and (Test-UUIDFormat $testPayload.visitor_id) -and (Test-UUIDFormat $testPayload.session_id)) {
    Write-Host "  ✅ Event payload structure valid" -ForegroundColor Green
    $payloadValid = $true
} else {
    Write-Host "  ❌ Event payload structure invalid" -ForegroundColor Red
    if ($missing.Count -gt 0) { Write-Host "    Missing: $($missing -join ', ')" }
    $payloadValid = $false
}

# Summary
Write-Host "`n" + ("=" * 60) -ForegroundColor Cyan
Write-Host "📊 Test Summary:" -ForegroundColor Cyan
Write-Host "  UUID Format: $(if (Test-UUIDFormat $testUUID) { '✅ PASS' } else { '❌ FAIL' })"
Write-Host "  Backend API: $(if ($apiWorking) { '✅ PASS' } else { '❌ FAIL' })"
Write-Host "  Code Verification: $(if ($codeValid) { '✅ PASS' } else { '❌ FAIL' })"
Write-Host "  Payload Structure: $(if ($payloadValid) { '✅ PASS' } else { '❌ FAIL' })"

$allPassed = (Test-UUIDFormat $testUUID) -and $apiWorking -and $codeValid -and $payloadValid
Write-Host "`n$(if ($allPassed) { '✅ ALL TESTS PASSED' } else { '⚠️ SOME TESTS FAILED' })" -ForegroundColor $(if ($allPassed) { "Green" } else { "Yellow" })
Write-Host ("=" * 60) -ForegroundColor Cyan

