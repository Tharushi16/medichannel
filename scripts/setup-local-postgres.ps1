[CmdletBinding()]
param(
    [string]$HostName = "",
    [int]$Port = 0,
    [string]$AdminUser = "",
    [string]$Database = "",
    [string]$AppUser = "",
    [string]$AppPassword = "",
    [string]$PostgresBinPath = "",
    [switch]$Seed
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot

function Read-DotEnvValue([string]$name) {
    $envPath = Join-Path $repoRoot ".env"
    if (-not (Test-Path $envPath)) {
        return $null
    }

    $line = Get-Content $envPath | Where-Object { $_ -match "^\s*$([regex]::Escape($name))\s*=" } | Select-Object -First 1
    if (-not $line) {
        return $null
    }

    $parts = $line -split "=", 2
    if ($parts.Count -lt 2 -or $null -eq $parts[1]) {
        return $null
    }

    $value = ([string]$parts[1]).Trim()
    if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    return $value
}

function Get-ConfigValue([string[]]$names) {
    foreach ($name in $names) {
        $environmentValue = [Environment]::GetEnvironmentVariable($name)
        if ($environmentValue) {
            return $environmentValue
        }

        $fileValue = Read-DotEnvValue $name
        if ($fileValue) {
            return $fileValue
        }
    }
    return $null
}

if (-not $HostName) {
    $HostName = Get-ConfigValue @("POSTGRES_HOST", "DB_HOST")
}
if (-not $HostName) {
    $HostName = "localhost"
}

if ($Port -eq 0) {
    $configuredPort = Get-ConfigValue @("POSTGRES_PORT", "DB_PORT")
    if ($configuredPort) {
        $Port = [int]$configuredPort
    } else {
        $Port = 5432
    }
}

if (-not $AdminUser) {
    $AdminUser = Get-ConfigValue @("POSTGRES_ADMIN_USER")
}
if (-not $AdminUser) {
    $AdminUser = "postgres"
}

if (-not $Database) {
    $Database = Get-ConfigValue @("POSTGRES_DB", "DB_NAME")
}
if (-not $Database) {
    $Database = "medichannel_db"
}

if (-not $AppUser) {
    $AppUser = Get-ConfigValue @("DB_USERNAME", "POSTGRES_USER")
}
if (-not $AppUser) {
    $AppUser = "medichannel_app"
}

if (-not $PostgresBinPath) {
    $PostgresBinPath = Get-ConfigValue @("POSTGRES_BIN_PATH")
}

function Find-PostgresTool([string]$toolName) {
    if ($PostgresBinPath) {
        $explicitCandidate = Join-Path $PostgresBinPath "$toolName.exe"
        if (Test-Path -LiteralPath $explicitCandidate) {
            return (Resolve-Path -LiteralPath $explicitCandidate).Path
        }
        throw "PostgreSQL tool '$toolName' was not found under POSTGRES_BIN_PATH '$PostgresBinPath'."
    }

    $command = Get-Command $toolName -ErrorAction SilentlyContinue
    if ($command) {
        return $command.Source
    }

    $postgresRoots = @(
        (Join-Path $env:ProgramFiles "PostgreSQL"),
        (Join-Path ${env:ProgramFiles(x86)} "PostgreSQL"),
        (Join-Path $env:LOCALAPPDATA "Programs\PostgreSQL")
    ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }

    foreach ($postgresRoot in $postgresRoots) {
        $candidate = Get-ChildItem -LiteralPath $postgresRoot -Directory -ErrorAction SilentlyContinue |
            Sort-Object Name -Descending |
            ForEach-Object { Join-Path $_.FullName "bin\$toolName.exe" } |
            Where-Object { Test-Path -LiteralPath $_ } |
            Select-Object -First 1
        if ($candidate) {
            return (Resolve-Path -LiteralPath $candidate).Path
        }
    }

    throw "PostgreSQL tool '$toolName' was not found. Add PostgreSQL's bin folder to PATH, set POSTGRES_BIN_PATH, or install PostgreSQL first."
}

$psql = Find-PostgresTool "psql"

function ConvertTo-SqlLiteral([string]$value) {
    return "'" + $value.Replace("'", "''") + "'"
}

foreach ($identifier in @(@{ Name = "AdminUser"; Value = $AdminUser }, @{ Name = "Database"; Value = $Database }, @{ Name = "AppUser"; Value = $AppUser })) {
    if ($identifier.Value -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') {
        throw "$($identifier.Name) must contain only letters, numbers and underscores, and cannot start with a number."
    }
}

function Invoke-Psql([string]$database, [string]$sql) {
    & $psql -h $HostName -p $Port -U $AdminUser -d $database -v ON_ERROR_STOP=1 -At -c $sql
    if ($LASTEXITCODE -ne 0) {
        throw "PostgreSQL command failed for database '$database'."
    }
}

function Invoke-PsqlScalar([string]$database, [string]$sql) {
    $result = Invoke-Psql $database $sql
    if ($null -eq $result) {
        return ""
    }

    return ([string]$result).Trim()
}

function Invoke-SqlFile([string]$database, [string]$path) {
    Write-Host "Applying $path"
    & $psql -h $HostName -p $Port -U $AdminUser -d $database -v ON_ERROR_STOP=1 -f $path
    if ($LASTEXITCODE -ne 0) {
        throw "SQL file failed: $path"
    }
}

$previousPgPassword = $env:PGPASSWORD
if (-not $env:PGPASSWORD) {
    $adminPassword = Read-Host "PostgreSQL password for '$AdminUser'" -AsSecureString
    $adminCredential = New-Object System.Management.Automation.PSCredential("unused", $adminPassword)
    $env:PGPASSWORD = $adminCredential.GetNetworkCredential().Password
}

if (-not $AppPassword) {
    $AppPassword = Get-ConfigValue @("DB_PASSWORD", "POSTGRES_PASSWORD")
}
if (-not $AppPassword) {
    $AppPassword = "medichannel_user"
    Write-Warning "No application password was found in environment variables or .env. Using the documented local default."
}

try {
    $roleExists = Invoke-PsqlScalar "postgres" "SELECT 1 FROM pg_roles WHERE rolname = '$AppUser';"
    if (-not $roleExists) {
        Write-Host "Creating PostgreSQL role '$AppUser'."
        Invoke-Psql "postgres" "CREATE ROLE $AppUser LOGIN PASSWORD $(ConvertTo-SqlLiteral $AppPassword);" | Out-Null
    } else {
        Write-Host "Role '$AppUser' already exists. Synchronizing its password with the local configuration."
        Invoke-Psql "postgres" "ALTER ROLE $AppUser LOGIN PASSWORD $(ConvertTo-SqlLiteral $AppPassword);" | Out-Null
    }

    # A missing database makes psql return no row; Invoke-PsqlScalar converts
    # that null result to an empty string so fresh database creation works.
    $databaseExists = Invoke-PsqlScalar "postgres" "SELECT 1 FROM pg_database WHERE datname = '$Database';"
    if (-not $databaseExists) {
        Write-Host "Creating database '$Database'."
        Invoke-Psql "postgres" "CREATE DATABASE $Database OWNER $AppUser;" | Out-Null
    } else {
        Write-Host "Database '$Database' already exists."
    }

    $usersTable = Invoke-PsqlScalar $Database "SELECT to_regclass('public.users');"
    $auditTable = Invoke-PsqlScalar $Database "SELECT to_regclass('public.audit_logs');"

    if (-not $usersTable -and -not $auditTable) {
        Invoke-SqlFile $Database (Join-Path $repoRoot "database\schema.sql")
    } elseif (-not $usersTable -or -not $auditTable) {
        throw "Database '$Database' is partially initialized. Repair or recreate it before running this script. No changes were made."
    } else {
        Write-Host "Base schema already exists."
    }

    Invoke-Psql $Database @"
CREATE TABLE IF NOT EXISTS public.schema_migrations (
    version VARCHAR(255) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"@ | Out-Null

    $migrationRoot = Join-Path $repoRoot "database\migrations"
    $migrationFiles = Get-ChildItem $migrationRoot -File -Filter "V*.sql" | Sort-Object Name
    foreach ($migration in $migrationFiles) {
        $migrationVersion = $migration.BaseName
        $migrationLiteral = ConvertTo-SqlLiteral $migrationVersion
        $alreadyApplied = Invoke-PsqlScalar $Database "SELECT 1 FROM public.schema_migrations WHERE version = $migrationLiteral;"
        if ($alreadyApplied -eq "1") {
            Write-Host "Skipping applied migration $migrationVersion."
            continue
        }

        Invoke-SqlFile $Database $migration.FullName
        Invoke-Psql $Database "INSERT INTO public.schema_migrations (version) VALUES ($migrationLiteral);" | Out-Null
    }

    Invoke-Psql $Database @"
GRANT CONNECT ON DATABASE $Database TO $AppUser;
GRANT USAGE ON SCHEMA public TO $AppUser;
GRANT SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public TO $AppUser;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO $AppUser;
ALTER DEFAULT PRIVILEGES FOR ROLE $AdminUser IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE, REFERENCES, TRIGGER ON TABLES TO $AppUser;
ALTER DEFAULT PRIVILEGES FOR ROLE $AdminUser IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO $AppUser;
ALTER ROLE $AppUser IN DATABASE $Database SET search_path TO public;
"@ | Out-Null

    if ($Seed) {
        Invoke-SqlFile $Database (Join-Path $repoRoot "database\seed\seed.sql")
        # Keep the local Doctor pages useful after a fresh setup by inserting
        # historical, current and future session records with the seed data.
        Invoke-SqlFile $Database (Join-Path $repoRoot "database\seed\doctor-dashboard-fixtures.sql")
    }

    $verification = Invoke-Psql $Database "SELECT current_database() || ' | ' || COALESCE(to_regclass('public.users')::text, 'MISSING') || ' | ' || COALESCE(to_regclass('public.audit_logs')::text, 'MISSING') || ' | ' || has_table_privilege('$AppUser', 'public.users', 'SELECT');"
    Write-Host "Database verification: $verification"
    Write-Host "Local PostgreSQL setup completed."
} finally {
    if ($null -eq $previousPgPassword) {
        Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    } else {
        $env:PGPASSWORD = $previousPgPassword
    }
}
