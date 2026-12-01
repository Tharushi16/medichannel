[CmdletBinding()]
param(
    [string[]]$MavenArgument = @("spring-boot:run")
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $repoRoot ".env"

if (-not (Test-Path -LiteralPath $envFile)) {
    throw "Missing $envFile. Copy .env.example to .env and fill the local values first."
}

# Spring Boot does not load dotenv files automatically. Import the root file
# into this process so the same command works on every developer machine.
Get-Content -LiteralPath $envFile | ForEach-Object {
    $line = $_.Trim()
    if (-not $line -or $line.StartsWith("#")) {
        return
    }

    $parts = $line -split "=", 2
    if ($parts.Count -ne 2) {
        return
    }

    $name = $parts[0].Trim()
    $value = $parts[1].Trim()
    if ($value.Length -ge 2 -and
        (($value.StartsWith('"') -and $value.EndsWith('"')) -or
         ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
    }

    [Environment]::SetEnvironmentVariable($name, $value, "Process")
}

# The local API seeder uses a protected fixture endpoint for historical
# sessions. This flag is enabled only by this developer-local runner and is
# disabled by default in application.yml and production deployments.
if (-not [Environment]::GetEnvironmentVariable("APP_LOCAL_FIXTURES_ENABLED", "Process")) {
    [Environment]::SetEnvironmentVariable("APP_LOCAL_FIXTURES_ENABLED", "true", "Process")
}

Push-Location $repoRoot
try {
    & mvn -f backend\pom.xml @MavenArgument
    if ($LASTEXITCODE -ne 0) {
        throw "Maven exited with code $LASTEXITCODE."
    }
} finally {
    Pop-Location
}
