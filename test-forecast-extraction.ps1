# Test forecast extraction endpoint
$apiUrl = "https://backend-fsp3l71ar-tabari-ropers-projects-6f2e090b.vercel.app/api/v1?action=parseForecast"

$testText = "Yeah, we're spending about `$20 a day on ads, have three creatives running, a TV mounting and camera mounting jobs in Greenville, South Carolina. Let's get an idea of it. We have technicians on standby. However, we are looking to acquire the first customers."

$body = @{
    text = $testText
    context = @{
        location = $null
        previousInputs = $null
    }
} | ConvertTo-Json

Write-Host "Testing forecast extraction..." -ForegroundColor Cyan
Write-Host "Input text: $testText" -ForegroundColor Yellow
Write-Host ""

try {
    $response = Invoke-RestMethod -Uri $apiUrl -Method POST -Body $body -ContentType "application/json"
    
    Write-Host "Response:" -ForegroundColor Green
    $response | ConvertTo-Json -Depth 10
    
    if ($response.ok -and $response.extracted) {
        Write-Host "`nExtracted Metrics:" -ForegroundColor Cyan
        Write-Host "  Daily Ad Spend: $($response.extracted.dailyAdSpend)" -ForegroundColor White
        Write-Host "  Services: $($response.extracted.services -join ', ')" -ForegroundColor White
        Write-Host "  Market: $($response.extracted.market)" -ForegroundColor White
        Write-Host "  Techs: $($response.extracted.techs)" -ForegroundColor White
        Write-Host "  Creatives: $($response.extracted.creatives)" -ForegroundColor White
        
        Write-Host "`nLocation Check:" -ForegroundColor Yellow
        if ($response.extracted.market -eq "Greenville, South Carolina") {
            Write-Host "  ✓ Location is CORRECT: $($response.extracted.market)" -ForegroundColor Green
        } elseif ($response.extracted.market -like "*Greenville*") {
            Write-Host "  ✗ Location is WRONG: $($response.extracted.market)" -ForegroundColor Red
            Write-Host "    Expected: Greenville, South Carolina" -ForegroundColor Red
        } else {
            Write-Host "  ? Location: $($response.extracted.market)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "Error in response:" -ForegroundColor Red
        $response | ConvertTo-Json -Depth 10
    }
} catch {
    Write-Host "Error calling API:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    if ($_.ErrorDetails) {
        Write-Host $_.ErrorDetails.Message -ForegroundColor Red
    }
}

