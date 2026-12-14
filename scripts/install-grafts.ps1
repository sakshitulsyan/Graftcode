param(
  [Parameter(Mandatory = $true)] [string] $AuthRegistryUrl,
  [Parameter(Mandatory = $true)] [string] $CatalogRegistryUrl,
  [Parameter(Mandatory = $true)] [string] $OrdersRegistryUrl,
  [string] $AuthPackage = "@graft/auth-service",
  [string] $CatalogPackage = "@graft/catalog-service",
  [string] $OrdersPackage = "@graft/orders-service"
)

$ErrorActionPreference = "Stop"
$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..")

Write-Host "Installing BE-BE Grafts into services/orders-service..." -ForegroundColor Cyan
Push-Location (Join-Path $RootDir "services\orders-service")
npm install --registry $AuthRegistryUrl $AuthPackage
npm install --registry $CatalogRegistryUrl $CatalogPackage
Pop-Location

Write-Host "Installing FE-BE Grafts into frontend..." -ForegroundColor Cyan
Push-Location (Join-Path $RootDir "frontend")
npm install --registry $AuthRegistryUrl $AuthPackage
npm install --registry $CatalogRegistryUrl $CatalogPackage
npm install --registry $OrdersRegistryUrl $OrdersPackage
Pop-Location

Write-Host "Live Graft packages installed! Set GRAFT_MODE=gateway and VITE_GRAFT_MODE=gateway in .env." -ForegroundColor Green
