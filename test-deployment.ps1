# Test Vercel Deployment - Run after deployment completes
# Usage: .\test-deployment.ps1

$baseUrl = "https://h2s-backend.vercel.app"

Write-Host "🧪 Testing Vercel Deployment" -ForegroundColor Cyan
Write-Host "=" * 60

# Test 1: Build Info Endpoint
Write-Host "`n1️⃣  Testing /api/build-info..." -ForegroundColor Yellow
try {
    $buildInfo = Invoke-RestMethod -Uri "$baseUrl/api/build-info" -Method GET
    Write-Host "✅ Build Info Endpoint: WORKING" -ForegroundColor Green
    Write-Host "   Commit: $($buildInfo.commit)"
    Write-Host "   Environment: $($buildInfo.environment)"
    Write-Host "   Timestamp: $($buildInfo.timestamp)"
} catch {
    Write-Host "❌ Build Info Endpoint: FAILED" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)"
}

# Test 2: Track Endpoint (GET)
Write-Host "`n2️⃣  Testing /api/track (GET)..." -ForegroundColor Yellow
try {
    $trackGet = Invoke-RestMethod -Uri "$baseUrl/api/track" -Method GET
    if ($trackGet.ok -eq $true) {
        Write-Host "✅ Track Endpoint (GET): WORKING" -ForegroundColor Green
        Write-Host "   Route: $($trackGet.route)"
        Write-Host "   Build: $($trackGet.build)"
    } else {
        Write-Host "❌ Track Endpoint (GET): Unexpected response" -ForegroundColor Red
        Write-Host "   Response: $($trackGet | ConvertTo-Json)"
    }
} catch {
    Write-Host "❌ Track Endpoint (GET): FAILED" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)"
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "   Response: $responseBody"
    }
}

# Test 3: Test Endpoint
Write-Host "`n3️⃣  Testing /api/test..." -ForegroundColor Yellow
try {
    $test = Invoke-RestMethod -Uri "$baseUrl/api/test" -Method GET
    Write-Host "✅ Test Endpoint: WORKING" -ForegroundColor Green
    Write-Host "   Message: $($test.message)"
} catch {
    Write-Host "❌ Test Endpoint: FAILED" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)"
}

# Test 4: V1 Endpoint (simple GET)
Write-Host "`n4️⃣  Testing /api/v1..." -ForegroundColor Yellow
try {
    $v1 = Invoke-RestMethod -Uri "$baseUrl/api/v1?action=tasks" -Method GET
    Write-Host "✅ V1 Endpoint: WORKING" -ForegroundColor Green
} catch {
    Write-Host "⚠️  V1 Endpoint: May require auth or specific params" -ForegroundColor Yellow
    Write-Host "   Error: $($_.Exception.Message)"
}

Write-Host "`n" + "=" * 60
Write-Host "✅ Testing Complete!" -ForegroundColor Cyan
Write-Host "`nIf /api/track returns { 'error': 'Unknown function' }, check:" -ForegroundColor Yellow
Write-Host "  1. Vercel Dashboard → Deployments → Latest → Build Logs"
Write-Host "  2. Look for 'Route (app)' section - should see /api/track listed"
Write-Host "  3. Check for any TypeScript/build errors in logs"

