$ErrorActionPreference = "Stop"

$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..")
$EnvFile = Join-Path $RootDir ".env"

if (Test-Path $EnvFile) {
  Get-Content $EnvFile | ForEach-Object {
    if ($_ -match "^\s*([^#][^=]+)=(.*)$") {
      $key = $matches[1].Trim()
      $val = $matches[2].Trim()
      [Environment]::SetEnvironmentVariable($key, $val, "Process")
    }
  }
}

$ggCmd = Get-Command gg -ErrorAction SilentlyContinue
if (-not $ggCmd) {
  Write-Host "Graftcode Gateway (gg) is not installed on PATH." -ForegroundColor Yellow
  Write-Host "Install it on Windows with: iwr https://grft.dev/get | iex" -ForegroundColor Cyan
  exit 1
}

$ProjectKey = $env:GC_PROJECT_KEY
$KeyArgs = @()
if ($ProjectKey -and $ProjectKey -ne "your_graftcode_project_key_here") {
  $KeyArgs = @("--projectKey", $ProjectKey)
  Write-Host "Using GC_PROJECT_KEY from .env" -ForegroundColor Green
} else {
  Write-Host "GC_PROJECT_KEY not configured in .env; launching Gateways in standalone mode." -ForegroundColor Yellow
}

$Services = @(
  @{ Name = "auth-service";    Path = (Join-Path $RootDir "services\auth-service\package.json");    Port = 8080; HttpPort = 8081 },
  @{ Name = "catalog-service"; Path = (Join-Path $RootDir "services\catalog-service\package.json"); Port = 8082; HttpPort = 8083 },
  @{ Name = "orders-service";  Path = (Join-Path $RootDir "services\orders-service\package.json");  Port = 8084; HttpPort = 8085 }
)

foreach ($svc in $Services) {
  Write-Host "Starting $($svc.Name) on ws://localhost:$($svc.Port)/ws (Vision http://localhost:$($svc.HttpPort))..." -ForegroundColor Cyan
  $argList = @($svc.Path, "--port", $svc.Port, "--httpPort", $svc.HttpPort, "--gatewayName", $svc.Name) + $KeyArgs
  Start-Process -FilePath $ggCmd.Source -ArgumentList $argList -WorkingDirectory (Split-Path $svc.Path)
}

Write-Host "`nAll 3 Graftcode Gateways launched! Open Vision UIs at:" -ForegroundColor Green
Write-Host "  AuthService:    http://localhost:8081"
Write-Host "  CatalogService: http://localhost:8083"
Write-Host "  OrdersService:  http://localhost:8085"
