# Hours Logging Endpoint Test Script
$API_URL = "https://backend-tabari-ropers-projects-6f2e090b.vercel.app/api/v1"
$testDate = (Get-Date -Format "yyyy-MM-dd")
$testUser = "TEST_USER_$(Get-Date -Format 'HHmmss')"

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  HOURS LOGGING ENDPOINT TEST SUITE" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan
Write-Host "API URL: $API_URL" -ForegroundColor Gray
Write-Host "Test Date: $testDate" -ForegroundColor Gray
Write-Host "Test User: $testUser`n" -ForegroundColor Gray

# Test 1: Valid Hours Submission
Write-Host "=== TEST 1: Valid Hours Submission ===" -ForegroundColor Yellow
$requestId1 = "test1_$(Get-Date -Format 'yyyyMMddHHmmss')"
$body1 = @{
    date = $testDate
    hours = 8.5
    tasks = "[SHIFT: 09:00 - 17:30 (8.5h)]`n`n[TASKS]`nTest task 1: Screened 5 candidates`nTest task 2: Booked 3 interviews`n`n[WINS/LEARNINGS]`nLearned new screening technique`n`n[BLOCKERS]`nNone"
    vaName = $testUser
    requestId = $requestId1
} | ConvertTo-Json -Compress

try {
    $response1 = Invoke-RestMethod -Uri "$API_URL?action=logHours" -Method POST -Body $body1 -ContentType "application/json" -ErrorAction Stop
    if ($response1.ok) {
        Write-Host "✅ SUCCESS" -ForegroundColor Green
        Write-Host "Entry ID: $($response1.result.Entry_ID)" -ForegroundColor White
        Write-Host "Hours: $($response1.result.Hours)" -ForegroundColor White
        Write-Host "Logged By: $($response1.result.Logged_By)" -ForegroundColor White
        $entryId = $response1.result.Entry_ID
    } else {
        Write-Host "❌ FAILED: $($response1.error)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ ERROR: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) {
        Write-Host "Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}

Start-Sleep -Seconds 2

# Test 2: Duplicate Prevention (Idempotency)
Write-Host "`n=== TEST 2: Duplicate Prevention (Same Date/User) ===" -ForegroundColor Yellow
$requestId2 = "test2_$(Get-Date -Format 'yyyyMMddHHmmss')"
$body2 = @{
    date = $testDate
    hours = 7.0
    tasks = "Attempting duplicate entry"
    vaName = $testUser
    requestId = $requestId2
} | ConvertTo-Json -Compress

try {
    $response2 = Invoke-RestMethod -Uri "$API_URL?action=logHours" -Method POST -Body $body2 -ContentType "application/json" -ErrorAction Stop
    if ($response2.ok) {
        Write-Host "❌ UNEXPECTED: Duplicate was allowed!" -ForegroundColor Red
    } else {
        Write-Host "✅ CORRECTLY REJECTED" -ForegroundColor Green
        Write-Host "Error: $($response2.error)" -ForegroundColor White
    }
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 409) {
        Write-Host "✅ CORRECTLY REJECTED (409 Conflict)" -ForegroundColor Green
    } else {
        Write-Host "❌ UNEXPECTED ERROR: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Start-Sleep -Seconds 2

# Test 3: Missing Required Fields
Write-Host "`n=== TEST 3: Missing Required Fields ===" -ForegroundColor Yellow
$requestId3 = "test3_$(Get-Date -Format 'yyyyMMddHHmmss')"
$body3 = @{
    date = $testDate
    hours = 8
    # Missing tasks and vaName
    requestId = $requestId3
} | ConvertTo-Json -Compress

try {
    $response3 = Invoke-RestMethod -Uri "$API_URL?action=logHours" -Method POST -Body $body3 -ContentType "application/json" -ErrorAction Stop
    if ($response3.ok) {
        Write-Host "❌ UNEXPECTED: Validation passed!" -ForegroundColor Red
    } else {
        Write-Host "✅ CORRECTLY REJECTED" -ForegroundColor Green
        Write-Host "Error: $($response3.error)" -ForegroundColor White
    }
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 400) {
        Write-Host "✅ CORRECTLY REJECTED (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Start-Sleep -Seconds 2

# Test 4: Invalid Hours Value (> 24)
Write-Host "`n=== TEST 4: Invalid Hours (> 24) ===" -ForegroundColor Yellow
$requestId4 = "test4_$(Get-Date -Format 'yyyyMMddHHmmss')"
$body4 = @{
    date = $testDate
    hours = 25
    tasks = "Invalid hours test"
    vaName = $testUser
    requestId = $requestId4
} | ConvertTo-Json -Compress

try {
    $response4 = Invoke-RestMethod -Uri "$API_URL?action=logHours" -Method POST -Body $body4 -ContentType "application/json" -ErrorAction Stop
    if ($response4.ok) {
        Write-Host "❌ UNEXPECTED: Invalid hours accepted!" -ForegroundColor Red
    } else {
        Write-Host "✅ CORRECTLY REJECTED" -ForegroundColor Green
        Write-Host "Error: $($response4.error)" -ForegroundColor White
    }
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 400) {
        Write-Host "✅ CORRECTLY REJECTED (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Start-Sleep -Seconds 2

# Test 5: GET Hours History
Write-Host "`n=== TEST 5: GET Hours History ===" -ForegroundColor Yellow
try {
    $response5 = Invoke-RestMethod -Uri "$API_URL?action=hours&vaName=$testUser" -Method GET -ErrorAction Stop
    if ($response5.ok) {
        Write-Host "✅ SUCCESS" -ForegroundColor Green
        $hours = $response5.hours
        Write-Host "Retrieved $($hours.Count) entries" -ForegroundColor White
        if ($hours.Count -gt 0) {
            Write-Host "`nFirst entry:" -ForegroundColor Gray
            Write-Host "  Entry ID: $($hours[0].Entry_ID)" -ForegroundColor White
            Write-Host "  Date: $($hours[0].Date)" -ForegroundColor White
            Write-Host "  Hours: $($hours[0].Hours)" -ForegroundColor White
            Write-Host "  Logged By: $($hours[0].Logged_By)" -ForegroundColor White
        }
    } else {
        Write-Host "❌ FAILED: $($response5.error)" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ ERROR: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.ErrorDetails.Message) {
        Write-Host "Details: $($_.ErrorDetails.Message)" -ForegroundColor Red
    }
}

# Test 6: Invalid Date Format
Write-Host "`n=== TEST 6: Invalid Date Format ===" -ForegroundColor Yellow
$requestId6 = "test6_$(Get-Date -Format 'yyyyMMddHHmmss')"
$body6 = @{
    date = "invalid-date"
    hours = 8
    tasks = "Invalid date test"
    vaName = $testUser
    requestId = $requestId6
} | ConvertTo-Json -Compress

try {
    $response6 = Invoke-RestMethod -Uri "$API_URL?action=logHours" -Method POST -Body $body6 -ContentType "application/json" -ErrorAction Stop
    if ($response6.ok) {
        Write-Host "❌ UNEXPECTED: Invalid date accepted!" -ForegroundColor Red
    } else {
        Write-Host "✅ CORRECTLY REJECTED" -ForegroundColor Green
        Write-Host "Error: $($response6.error)" -ForegroundColor White
    }
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 400) {
        Write-Host "✅ CORRECTLY REJECTED (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  TEST SUITE COMPLETE" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan
Write-Host "Check Vercel logs for [HOURS] prefixed entries" -ForegroundColor Gray
Write-Host "Test User: $testUser" -ForegroundColor Gray
Write-Host "Test Date: $testDate`n" -ForegroundColor Gray

