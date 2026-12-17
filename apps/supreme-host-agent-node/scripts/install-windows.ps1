# Install supreme-host-agent.exe as an auto-start Windows service.
#
# Run from an elevated PowerShell prompt:
#   .\install-windows.ps1 -AgentId host-1 -ApiUrl https://api.example.com/api -RegistrationToken <one-time>
#
# Redis is still required on this machine. Docker and WSL2 need virtualization,
# so use a native Windows Redis (Memurai or another Redis-compatible service)
# listening on 127.0.0.1:6379 unless you pass -RedisHost / -RedisPort.
#
# The exe is unsigned. Windows SmartScreen will warn until it is code-signed.
# Smoke-test on this machine after install: the first start consumes the
# registration token, and a second start must succeed with that field gone
# from config.json. Trigger one collect-game-data run so the parse worker loads.

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string]$AgentId,

  [Parameter(Mandatory = $true)]
  [string]$ApiUrl,

  [string]$RegistrationToken,

  [string]$RedisHost = '127.0.0.1',

  [int]$RedisPort = 6379,

  [int]$GameDataIntervalMs = 300000,

  [string]$ExeSource = '.\supreme-host-agent.exe',

  [string]$InstallDir = $(Join-Path $env:ProgramFiles 'SupremeGaming\agent')
)

$ErrorActionPreference = 'Stop'

$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)

if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Error 'Run this script from an elevated PowerShell.'
  exit 1
}

if (-not (Test-Path -LiteralPath $ExeSource)) {
  Write-Error "Executable not found: $ExeSource"
  exit 1
}

$programData = if ($env:ProgramData) { $env:ProgramData } else { 'C:\ProgramData' }
$dataDir = Join-Path $programData 'SupremeGaming\agent'
$exe = Join-Path $InstallDir 'supreme-host-agent.exe'

New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null

$config = [ordered]@{
  agentId = $AgentId
  apiUrl = $ApiUrl
  redisHost = $RedisHost
  redisPort = $RedisPort
  gameDataIntervalMs = $GameDataIntervalMs
}

if ($RegistrationToken) {
  $config.registrationToken = $RegistrationToken
}

$configPath = Join-Path $dataDir 'config.json'
$json = ($config | ConvertTo-Json -Depth 4) + "`n"
[System.IO.File]::WriteAllText($configPath, $json)

Copy-Item -LiteralPath $ExeSource -Destination $exe -Force

$serviceName = 'SupremeHostAgent'
$existing = Get-Service -Name $serviceName -ErrorAction SilentlyContinue

if ($existing) {
  if ($existing.Status -eq 'Running') {
    Stop-Service -Name $serviceName -Force
  }

  & sc.exe delete $serviceName | Out-Null
  Start-Sleep -Seconds 2
}

& sc.exe create $serviceName binPath= "`"$exe`"" start= auto DisplayName= "Supreme Gaming Host Agent"
if ($LASTEXITCODE -ne 0) {
  Write-Error "sc.exe create failed with exit code $LASTEXITCODE"
  exit $LASTEXITCODE
}

& sc.exe description $serviceName "Supreme Gaming host agent. Collects game data and heartbeats for the control plane."
& sc.exe failure $serviceName reset= 86400 actions= restart/5000/restart/5000/restart/5000
& sc.exe start $serviceName

if ($LASTEXITCODE -ne 0) {
  Write-Error "Failed to start $serviceName (exit $LASTEXITCODE). Confirm Redis is listening on ${RedisHost}:${RedisPort}."
  exit $LASTEXITCODE
}

Write-Host "Installed $exe"
Write-Host "Config: $configPath"
Write-Host "Service $serviceName is set to start automatically."
