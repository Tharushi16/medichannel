[CmdletBinding()]
param(
    [string]$HostName = "",
    [int]$Port = 0,
    [string]$AdminUser = "",
    [string]$Database = "",
    [string]$PostgresBinPath = "",
    [switch]$ConfirmReset
)

# This script deliberately requires -ConfirmReset because it removes every
# record from the configured local database before inserting test data.
$ErrorActionPreference = "Stop"
if (-not $ConfirmReset) {
    throw "This deletes all records from the configured database. Re-run with -ConfirmReset when that is intended."
}

$repoRoot = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $repoRoot ".env"

function Read-DotEnvValue([string]$name) {
    if (-not (Test-Path -LiteralPath $envPath)) { return $null }
    $line = Get-Content -LiteralPath $envPath |
        Where-Object { $_ -match "^\s*$([regex]::Escape($name))\s*=" } |
        Select-Object -First 1
    if (-not $line) { return $null }
    $value = ($line -split "=", 2)[1].Trim()
    if ($value.Length -ge 2 -and
        (($value.StartsWith('"') -and $value.EndsWith('"')) -or
         ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    return $value
}

function ConfigValue([string[]]$names) {
    foreach ($name in $names) {
        $value = [Environment]::GetEnvironmentVariable($name)
        if ($value) { return $value }
        $value = Read-DotEnvValue $name
        if ($value) { return $value }
    }
    return $null
}

if (-not $HostName) { $HostName = ConfigValue @("POSTGRES_HOST", "DB_HOST") }
if (-not $HostName) { $HostName = "localhost" }
if ($Port -eq 0) {
    $configuredPort = ConfigValue @("POSTGRES_PORT", "DB_PORT")
    $Port = if ($configuredPort) { [int]$configuredPort } else { 5432 }
}
if (-not $AdminUser) { $AdminUser = ConfigValue @("POSTGRES_ADMIN_USER") }
if (-not $AdminUser) { $AdminUser = "postgres" }
if (-not $Database) { $Database = ConfigValue @("POSTGRES_DB", "DB_NAME") }
if (-not $Database) { $Database = "medichannel_db" }
if (-not $PostgresBinPath) { $PostgresBinPath = ConfigValue @("POSTGRES_BIN_PATH") }

function Find-PostgresTool([string]$toolName) {
    if ($PostgresBinPath) {
        $candidate = Join-Path $PostgresBinPath "$toolName.exe"
        if (Test-Path -LiteralPath $candidate) { return (Resolve-Path -LiteralPath $candidate).Path }
        throw "PostgreSQL tool '$toolName' was not found under '$PostgresBinPath'."
    }
    $command = Get-Command $toolName -ErrorAction SilentlyContinue
    if ($command) { return $command.Source }
    $roots = @(
        (Join-Path $env:ProgramFiles "PostgreSQL"),
        (Join-Path ${env:ProgramFiles(x86)} "PostgreSQL"),
        (Join-Path $env:LOCALAPPDATA "Programs\PostgreSQL")
    ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
    foreach ($root in $roots) {
        $candidate = Get-ChildItem -LiteralPath $root -Directory -ErrorAction SilentlyContinue |
            Sort-Object Name -Descending |
            ForEach-Object { Join-Path $_.FullName "bin\$toolName.exe" } |
            Where-Object { Test-Path -LiteralPath $_ } |
            Select-Object -First 1
        if ($candidate) { return (Resolve-Path -LiteralPath $candidate).Path }
    }
    throw "PostgreSQL tool '$toolName' was not found. Set -PostgresBinPath or add PostgreSQL bin to PATH."
}

function Sql([string]$value) {
    return "'" + $value.Replace("'", "''") + "'"
}

function SqlNullable([string]$value) {
    if ($null -eq $value) { return "NULL" }
    return Sql $value
}

$encryptionBase64 = ConfigValue @("APP_ENCRYPTION_KEY_BASE64")
$hmacBase64 = ConfigValue @("APP_HMAC_KEY_BASE64")
if (-not $encryptionBase64 -or -not $hmacBase64) {
    throw "APP_ENCRYPTION_KEY_BASE64 and APP_HMAC_KEY_BASE64 must be configured in .env."
}

try {
    $encryptionKey = [Convert]::FromBase64String($encryptionBase64)
    $hmacKey = [Convert]::FromBase64String($hmacBase64)
} catch {
    throw "The configured encryption or HMAC key is not valid Base64."
}
if ($encryptionKey.Length -lt 32 -or $hmacKey.Length -lt 32) {
    throw "The encryption and HMAC keys must each contain at least 32 decoded bytes."
}

function Encrypt-Value([string]$plaintext) {
    $nonce = New-Object byte[] 12
    # Use the instance API for compatibility with Windows PowerShell/.NET
    # versions that do not expose RandomNumberGenerator.Fill as a static method.
    $random = [Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $random.GetBytes($nonce)
    } finally {
        $random.Dispose()
    }
    $plainBytes = [Text.Encoding]::UTF8.GetBytes($plaintext)
    $cipherBytes = New-Object byte[] $plainBytes.Length
    $tag = New-Object byte[] 16
    $aes = [Security.Cryptography.AesGcm]::new($encryptionKey, 16)
    try {
        $aes.Encrypt($nonce, $plainBytes, $cipherBytes, $tag)
    } finally {
        $aes.Dispose()
    }
    # Java CryptoService stores nonce + ciphertext + GCM tag as one Base64 value.
    $combined = New-Object byte[] ($nonce.Length + $cipherBytes.Length + $tag.Length)
    [Array]::Copy($nonce, 0, $combined, 0, $nonce.Length)
    [Array]::Copy($cipherBytes, 0, $combined, $nonce.Length, $cipherBytes.Length)
    [Array]::Copy($tag, 0, $combined, $nonce.Length + $cipherBytes.Length, $tag.Length)
    return [Convert]::ToBase64String($combined)
}

function Hash-Value([string]$value) {
    $hmac = [Security.Cryptography.HMACSHA256]::new($hmacKey)
    try {
        return ([Convert]::ToHexString($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes($value.Trim().ToLowerInvariant())))).ToLowerInvariant()
    } finally {
        $hmac.Dispose()
    }
}

$sql = [System.Collections.Generic.List[string]]::new()
$sql.Add("BEGIN;")
$sql.Add("SET TIME ZONE 'UTC';")
$sql.Add("TRUNCATE TABLE audit_logs, feedback, notices, notifications, chat_messages, consultations, payments, appointments, sessions, rooms, doctors, specialisations, patients, users RESTART IDENTITY CASCADE;")

$passwordHash = '$2a$10$uNiIbW9XEAOY915nGW8Dt.VIua97xHfq/PIDc3cz0U739TIkojsu.'
$users = @(
    @{ id = 1; name = "System Administrator"; email = "admin.test@medichannel.local"; role = "ADMIN"; zone = "UTC" },
    @{ id = 2; name = "Nadeesha Fernando"; email = "manager.test@medichannel.local"; role = "MANAGER"; zone = "Asia/Colombo" },
    @{ id = 3; name = "Dr. Amara Perera"; email = "doctor.amara@medichannel.local"; role = "DOCTOR"; zone = "Asia/Colombo" },
    @{ id = 4; name = "Dr. Ravi Silva"; email = "doctor.ravi@medichannel.local"; role = "DOCTOR"; zone = "Asia/Kolkata" },
    @{ id = 5; name = "Kasun Jayawardena"; email = "patient.kasun@medichannel.local"; role = "CUSTOMER"; zone = "Asia/Colombo" },
    @{ id = 6; name = "Madhavi Perera"; email = "patient.madhavi@medichannel.local"; role = "CUSTOMER"; zone = "Asia/Colombo" },
    @{ id = 7; name = "Tharindu Fernando"; email = "patient.tharindu@medichannel.local"; role = "CUSTOMER"; zone = "Asia/Dubai" },
    @{ id = 8; name = "Ayesha Khan"; email = "patient.ayesha@medichannel.local"; role = "CUSTOMER"; zone = "Europe/London" },
    @{ id = 9; name = "Nimal de Silva"; email = "patient.nimal@medichannel.local"; role = "CUSTOMER"; zone = "UTC" },
    @{ id = 10; name = "Sithmi Gunasekara"; email = "patient.sithmi@medichannel.local"; role = "CUSTOMER"; zone = "Australia/Sydney" }
)
foreach ($user in $users) {
    $sql.Add("INSERT INTO users (id, full_name_ciphertext, email_ciphertext, email_lookup_hash, password_hash, role, active, password_change_required, time_zone) VALUES ($($user.id), $(Sql (Encrypt-Value $user.name)), $(Sql (Encrypt-Value $user.email)), $(Sql (Hash-Value $user.email)), $(Sql $passwordHash), $(Sql $user.role), TRUE, FALSE, $(Sql $user.zone));")
}

$patients = @(
    @{ id = 1; user = 5; nic = "199012345678"; dob = "1990-04-12"; gender = "MALE"; phone = "0712345001"; address = "12 Lake Road, Colombo" },
    @{ id = 2; user = 6; nic = "198856789012"; dob = "1988-11-03"; gender = "FEMALE"; phone = "0712345002"; address = "45 Temple Street, Kandy" },
    @{ id = 3; user = 7; nic = "199534567890"; dob = "1995-07-19"; gender = "MALE"; phone = "0712345003"; address = "8 Main Street, Galle" },
    @{ id = 4; user = 8; nic = "199876543210"; dob = "1998-02-25"; gender = "FEMALE"; phone = "0712345004"; address = "21 Park Avenue, Negombo" },
    @{ id = 5; user = 9; nic = "198345678901"; dob = "1983-09-08"; gender = "MALE"; phone = "0712345005"; address = "7 Station Road, Matara" },
    @{ id = 6; user = 10; nic = "200167890123"; dob = "2001-12-14"; gender = "FEMALE"; phone = "0712345006"; address = "63 Hill Street, Kurunegala" }
)
foreach ($patient in $patients) {
    $sql.Add("INSERT INTO patients (id, user_id, nic_ciphertext, nic_lookup_hash, date_of_birth_ciphertext, gender, phone_ciphertext, address_ciphertext) VALUES ($($patient.id), $($patient.user), $(Sql (Encrypt-Value $patient.nic)), $(Sql (Hash-Value $patient.nic)), $(Sql (Encrypt-Value $patient.dob)), $(Sql $patient.gender), $(Sql (Encrypt-Value $patient.phone)), $(Sql (Encrypt-Value $patient.address)));")
}

$specialisations = @(
    @{ id = 1; name = "Cardiology"; description = "Heart and cardiovascular care" },
    @{ id = 2; name = "Dermatology"; description = "Skin and related conditions" },
    @{ id = 3; name = "Paediatrics"; description = "Medical care for children" },
    @{ id = 4; name = "Neurology"; description = "Nervous system and brain care" },
    @{ id = 5; name = "General Medicine"; description = "General health assessment and treatment" }
)
foreach ($specialisation in $specialisations) {
    $sql.Add("INSERT INTO specialisations (id, name, description, is_active) VALUES ($($specialisation.id), $(Sql $specialisation.name), $(Sql $specialisation.description), TRUE);")
}

$doctors = @(
    @{ id = 1; user = 3; specialisation = 1; slmc = "SLMC-TEST-1001"; qualifications = "MBBS, MD Cardiology"; years = 12; fee = "2500.00"; bio = "Experienced cardiologist providing adult heart-care consultations." },
    @{ id = 2; user = 4; specialisation = 2; slmc = "SLMC-TEST-1002"; qualifications = "MBBS, MD Dermatology"; years = 8; fee = "3000.00"; bio = "Dermatologist focused on practical treatment and skin health." }
)
foreach ($doctor in $doctors) {
    $sql.Add("INSERT INTO doctors (id, user_id, specialisation_id, slmc_number, qualifications, experience_years, consultation_fee, bio, is_active) VALUES ($($doctor.id), $($doctor.user), $($doctor.specialisation), $(Sql $doctor.slmc), $(Sql $doctor.qualifications), $($doctor.years), $($doctor.fee), $(Sql $doctor.bio), TRUE);")
}

$rooms = @(
    @{ id = 1; name = "Consultation Room 01"; location = "Ground Floor" },
    @{ id = 2; name = "Consultation Room 02"; location = "Ground Floor" },
    @{ id = 3; name = "Consultation Room 03"; location = "First Floor" },
    @{ id = 4; name = "Consultation Room 04"; location = "First Floor" }
)
foreach ($room in $rooms) {
    $sql.Add("INSERT INTO rooms (id, room_name, location, is_active) VALUES ($($room.id), $(Sql $room.name), $(Sql $room.location), TRUE);")
}

# Ten sessions cover historical, current, future, physical and online flows.
$sessions = @(
    @{ id = 1; doctor = 1; room = 1; date = "CURRENT_DATE - 3"; start = "09:00"; end = "12:00"; type = "PHYSICAL"; status = "COMPLETED"; next = 3; serving = 2; fee = "2500.00" },
    @{ id = 2; doctor = 1; room = $null; date = "CURRENT_DATE - 2"; start = "13:00"; end = "16:00"; type = "ONLINE"; status = "COMPLETED"; next = 3; serving = 2; fee = "2500.00" },
    @{ id = 3; doctor = 1; room = 1; date = "CURRENT_DATE"; start = "09:00"; end = "12:00"; type = "PHYSICAL"; status = "OPEN"; next = 3; serving = 1; fee = "2500.00" },
    @{ id = 4; doctor = 1; room = $null; date = "CURRENT_DATE"; start = "14:00"; end = "17:00"; type = "ONLINE"; status = "OPEN"; next = 3; serving = 0; fee = "2500.00" },
    @{ id = 5; doctor = 1; room = 1; date = "CURRENT_DATE + 2"; start = "09:00"; end = "12:00"; type = "PHYSICAL"; status = "SCHEDULED"; next = 1; serving = 0; fee = "2500.00" },
    @{ id = 6; doctor = 2; room = 2; date = "CURRENT_DATE - 3"; start = "10:00"; end = "13:00"; type = "PHYSICAL"; status = "COMPLETED"; next = 3; serving = 2; fee = "3000.00" },
    @{ id = 7; doctor = 2; room = $null; date = "CURRENT_DATE - 1"; start = "14:00"; end = "17:00"; type = "ONLINE"; status = "COMPLETED"; next = 2; serving = 1; fee = "3000.00" },
    @{ id = 8; doctor = 2; room = 2; date = "CURRENT_DATE"; start = "14:00"; end = "17:00"; type = "PHYSICAL"; status = "IN_PROGRESS"; next = 2; serving = 1; fee = "3000.00" },
    @{ id = 9; doctor = 2; room = $null; date = "CURRENT_DATE + 1"; start = "10:00"; end = "13:00"; type = "ONLINE"; status = "SCHEDULED"; next = 1; serving = 0; fee = "3000.00" },
    @{ id = 10; doctor = 2; room = 3; date = "CURRENT_DATE + 3"; start = "15:00"; end = "18:00"; type = "PHYSICAL"; status = "SCHEDULED"; next = 1; serving = 0; fee = "3000.00" }
)
foreach ($session in $sessions) {
    $roomValue = if ($null -eq $session.room) { "NULL" } else { $session.room }
    $sql.Add("INSERT INTO sessions (id, doctor_id, room_id, session_date, start_time, end_time, session_type, max_patients, minutes_per_patient, delay_minutes, consultation_fee, status, next_appointment_number, now_serving_number) VALUES ($($session.id), $($session.doctor), $roomValue, $($session.date), $(Sql $session.start), $(Sql $session.end), $(Sql $session.type), 10, 15, 0, $($session.fee), $(Sql $session.status), $($session.next), $($session.serving));")
}

$appointments = @(
    @{ id = 1; session = 1; patient = 1; number = 1; reason = "Routine cardiac follow-up"; status = "COMPLETED"; payment = "PAID"; method = "CASH"; booked = "CURRENT_TIMESTAMP - INTERVAL '20 days'"; arrived = "CURRENT_TIMESTAMP - INTERVAL '20 days' + INTERVAL '10 minutes'"; estimated = "CURRENT_TIMESTAMP - INTERVAL '20 days'"; cancelled = $null },
    @{ id = 2; session = 1; patient = 2; number = 2; reason = "Blood pressure review"; status = "NO_SHOW"; payment = "PENDING"; method = $null; booked = "CURRENT_TIMESTAMP - INTERVAL '20 days'"; arrived = $null; estimated = "CURRENT_TIMESTAMP - INTERVAL '20 days'"; cancelled = $null },
    @{ id = 3; session = 2; patient = 3; number = 1; reason = "Skin condition consultation"; status = "COMPLETED"; payment = "PAID"; method = "CARD"; booked = "CURRENT_TIMESTAMP - INTERVAL '12 days'"; arrived = "CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '5 minutes'"; estimated = "CURRENT_TIMESTAMP - INTERVAL '12 days'"; cancelled = $null },
    @{ id = 4; session = 2; patient = 4; number = 2; reason = "Follow-up treatment discussion"; status = "COMPLETED"; payment = "PAID"; method = "CASH"; booked = "CURRENT_TIMESTAMP - INTERVAL '12 days'"; arrived = "CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '20 minutes'"; estimated = "CURRENT_TIMESTAMP - INTERVAL '12 days'"; cancelled = $null },
    @{ id = 5; session = 3; patient = 5; number = 1; reason = "Annual health screening"; status = "BOOKED"; payment = "PENDING"; method = $null; booked = "CURRENT_TIMESTAMP - INTERVAL '2 hours'"; arrived = $null; estimated = "CURRENT_TIMESTAMP + INTERVAL '1 hour'"; cancelled = $null },
    @{ id = 6; session = 3; patient = 6; number = 2; reason = "Recurring headache assessment"; status = "ARRIVED"; payment = "PAID"; method = "CARD"; booked = "CURRENT_TIMESTAMP - INTERVAL '3 hours'"; arrived = "CURRENT_TIMESTAMP - INTERVAL '10 minutes'"; estimated = "CURRENT_TIMESTAMP + INTERVAL '15 minutes'"; cancelled = $null },
    @{ id = 7; session = 4; patient = 1; number = 1; reason = "Online consultation follow-up"; status = "IN_CONSULTATION"; payment = "PAID"; method = "CARD"; booked = "CURRENT_TIMESTAMP - INTERVAL '1 day'"; arrived = "CURRENT_TIMESTAMP - INTERVAL '15 minutes'"; estimated = "CURRENT_TIMESTAMP - INTERVAL '5 minutes'"; cancelled = $null },
    @{ id = 8; session = 4; patient = 2; number = 2; reason = "Medication review"; status = "BOOKED"; payment = "PENDING"; method = $null; booked = "CURRENT_TIMESTAMP - INTERVAL '1 day'"; arrived = $null; estimated = "CURRENT_TIMESTAMP + INTERVAL '45 minutes'"; cancelled = $null },
    @{ id = 9; session = 6; patient = 3; number = 1; reason = "Dermatology review"; status = "COMPLETED"; payment = "PAID"; method = "CASH"; booked = "CURRENT_TIMESTAMP - INTERVAL '18 days'"; arrived = "CURRENT_TIMESTAMP - INTERVAL '18 days' + INTERVAL '8 minutes'"; estimated = "CURRENT_TIMESTAMP - INTERVAL '18 days'"; cancelled = $null },
    @{ id = 10; session = 8; patient = 5; number = 1; reason = "New skin rash assessment"; status = "CANCELLED"; payment = "PENDING"; method = $null; booked = "CURRENT_TIMESTAMP - INTERVAL '4 days'"; arrived = $null; estimated = "CURRENT_TIMESTAMP"; cancelled = "CURRENT_TIMESTAMP - INTERVAL '2 days'" }
)
foreach ($appointment in $appointments) {
    $methodValue = SqlNullable $appointment.method
    $arrivedValue = if ($appointment.arrived) { $appointment.arrived } else { "NULL" }
    $cancelledValue = if ($appointment.cancelled) { $appointment.cancelled } else { "NULL" }
    $sql.Add("INSERT INTO appointments (id, session_id, patient_id, appointment_number, reason_for_visit_ciphertext, appointment_status, payment_status, payment_method, booked_at, arrived_at, cancelled_at, estimated_at) VALUES ($($appointment.id), $($appointment.session), $($appointment.patient), $($appointment.number), $(Sql (Encrypt-Value $appointment.reason)), $(Sql $appointment.status), $(Sql $appointment.payment), $methodValue, $($appointment.booked), $arrivedValue, $cancelledValue, $($appointment.estimated));")
}

$payments = @(
    @{ id = 1; appointment = 1; amount = "2500.00"; method = "CASH"; status = "PAID"; paid = "CURRENT_TIMESTAMP - INTERVAL '20 days'" },
    @{ id = 2; appointment = 2; amount = "2500.00"; method = $null; status = "PENDING"; paid = $null },
    @{ id = 3; appointment = 3; amount = "2500.00"; method = "CARD"; status = "PAID"; paid = "CURRENT_TIMESTAMP - INTERVAL '12 days'" },
    @{ id = 4; appointment = 4; amount = "2500.00"; method = "CASH"; status = "PAID"; paid = "CURRENT_TIMESTAMP - INTERVAL '12 days'" },
    @{ id = 5; appointment = 5; amount = "2500.00"; method = $null; status = "PENDING"; paid = $null },
    @{ id = 6; appointment = 6; amount = "2500.00"; method = "CARD"; status = "PAID"; paid = "CURRENT_TIMESTAMP - INTERVAL '10 minutes'" },
    @{ id = 7; appointment = 7; amount = "2500.00"; method = "CARD"; status = "PAID"; paid = "CURRENT_TIMESTAMP - INTERVAL '5 minutes'" },
    @{ id = 8; appointment = 8; amount = "2500.00"; method = $null; status = "PENDING"; paid = $null },
    @{ id = 9; appointment = 9; amount = "3000.00"; method = "CASH"; status = "PAID"; paid = "CURRENT_TIMESTAMP - INTERVAL '18 days'" },
    @{ id = 10; appointment = 10; amount = "3000.00"; method = $null; status = "PENDING"; paid = $null }
)
foreach ($payment in $payments) {
    $methodValue = SqlNullable $payment.method
    $paidValue = if ($payment.paid) { $payment.paid } else { "NULL" }
    $sql.Add("INSERT INTO payments (id, appointment_id, amount, payment_method, payment_status, paid_at, recorded_by) VALUES ($($payment.id), $($payment.appointment), $($payment.amount), $methodValue, $(Sql $payment.status), $paidValue, 2);")
}

$consultations = @(
    @{ id = 1; appointment = 1; diagnosis = "Stable blood pressure"; advice = "Continue prescribed medication and monitor blood pressure."; prescription = "Continue current medication"; notes = "Routine follow-up completed."; started = "CURRENT_TIMESTAMP - INTERVAL '20 days'"; completed = "CURRENT_TIMESTAMP - INTERVAL '20 days' + INTERVAL '30 minutes'" },
    @{ id = 2; appointment = 3; diagnosis = "Contact dermatitis"; advice = "Avoid the identified irritant and use the prescribed cream."; prescription = "Topical treatment for 14 days"; notes = "Online review completed."; started = "CURRENT_TIMESTAMP - INTERVAL '12 days'"; completed = "CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '25 minutes'" },
    @{ id = 3; appointment = 4; diagnosis = "Improving skin inflammation"; advice = "Return if symptoms worsen or spread."; prescription = "Continue topical treatment"; notes = "Follow-up consultation completed."; started = "CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '30 minutes'"; completed = "CURRENT_TIMESTAMP - INTERVAL '12 days' + INTERVAL '55 minutes'" },
    @{ id = 4; appointment = 7; diagnosis = "Migraine follow-up"; advice = "Maintain hydration and a regular sleep schedule."; prescription = "As-needed migraine medication"; notes = "Consultation is currently in progress."; started = "CURRENT_TIMESTAMP - INTERVAL '10 minutes'"; completed = $null },
    @{ id = 5; appointment = 9; diagnosis = "Mild eczema"; advice = "Use fragrance-free skin products."; prescription = "Moisturiser twice daily"; notes = "Dermatology consultation completed."; started = "CURRENT_TIMESTAMP - INTERVAL '18 days'"; completed = "CURRENT_TIMESTAMP - INTERVAL '18 days' + INTERVAL '30 minutes'" }
)
foreach ($consultation in $consultations) {
    $completedValue = if ($consultation.completed) { $consultation.completed } else { "NULL" }
    $sql.Add("INSERT INTO consultations (id, appointment_id, diagnosis_summary_encrypted, advice_encrypted, prescription_encrypted, consultation_notes_encrypted, started_at, completed_at) VALUES ($($consultation.id), $($consultation.appointment), $(Sql (Encrypt-Value $consultation.diagnosis)), $(Sql (Encrypt-Value $consultation.advice)), $(Sql (Encrypt-Value $consultation.prescription)), $(Sql (Encrypt-Value $consultation.notes)), $($consultation.started), $completedValue);")
}

$messages = @(
    @{ id = 1; consultation = 2; sender = 7; text = "The rash is improving but still itchy." },
    @{ id = 2; consultation = 2; sender = 3; text = "Please continue the treatment and avoid the irritant." },
    @{ id = 3; consultation = 2; sender = 7; text = "Understood, thank you doctor." },
    @{ id = 4; consultation = 4; sender = 5; text = "I have had fewer headaches this week." },
    @{ id = 5; consultation = 4; sender = 3; text = "That is encouraging. Let us review the triggers." },
    @{ id = 6; consultation = 4; sender = 5; text = "I will keep a record of the symptoms." },
    @{ id = 7; consultation = 1; sender = 3; text = "Your follow-up results look stable." },
    @{ id = 8; consultation = 1; sender = 5; text = "Thank you for explaining the next steps." },
    @{ id = 9; consultation = 5; sender = 4; text = "Please continue the skin-care routine." },
    @{ id = 10; consultation = 5; sender = 7; text = "I will follow the advice." }
)
foreach ($message in $messages) {
    $sql.Add("INSERT INTO chat_messages (id, consultation_id, sender_user_id, message_encrypted, message_length) VALUES ($($message.id), $($message.consultation), $($message.sender), $(Sql (Encrypt-Value $message.text)), $($message.text.Length));")
}

$notifications = @(
    @{ id = 1; user = 5; type = "APPOINTMENT_CONFIRMED"; title = "Appointment confirmed"; message = "Your health screening appointment is confirmed."; read = "FALSE" },
    @{ id = 2; user = 6; type = "PAYMENT_REMINDER"; title = "Payment reminder"; message = "Payment is pending for your upcoming appointment."; read = "FALSE" },
    @{ id = 3; user = 7; type = "CONSULTATION_READY"; title = "Consultation summary ready"; message = "Your completed consultation summary is available."; read = "TRUE" },
    @{ id = 4; user = 8; type = "APPOINTMENT_COMPLETED"; title = "Visit completed"; message = "Please share feedback about your recent visit."; read = "FALSE" },
    @{ id = 5; user = 9; type = "SYSTEM_NOTICE"; title = "Clinic hours updated"; message = "Please check the latest hospital notice."; read = "TRUE" },
    @{ id = 6; user = 10; type = "APPOINTMENT_CANCELLED"; title = "Appointment cancelled"; message = "Your cancelled appointment has been recorded."; read = "TRUE" },
    @{ id = 7; user = 3; type = "NEW_APPOINTMENT"; title = "New patient appointment"; message = "A new patient is waiting in your session queue."; read = "FALSE" },
    @{ id = 8; user = 4; type = "NEW_APPOINTMENT"; title = "Upcoming appointment"; message = "You have an upcoming dermatology appointment."; read = "FALSE" },
    @{ id = 9; user = 2; type = "PAYMENT_RECORDED"; title = "Payment recorded"; message = "A card payment was recorded successfully."; read = "TRUE" },
    @{ id = 10; user = 1; type = "SYSTEM_INITIALIZED"; title = "Local test data loaded"; message = "The local test dataset was created successfully."; read = "TRUE" }
)
foreach ($notification in $notifications) {
    $sql.Add("INSERT INTO notifications (id, user_id, notification_type, title, message, is_read) VALUES ($($notification.id), $($notification.user), $(Sql $notification.type), $(Sql $notification.title), $(Sql $notification.message), $($notification.read));")
}

$feedback = @(
    @{ id = 1; appointment = 1; patient = 1; rating = 5; comment = "The doctor explained everything clearly." },
    @{ id = 2; appointment = 3; patient = 3; rating = 4; comment = "The online consultation was convenient." },
    @{ id = 3; appointment = 4; patient = 4; rating = 5; comment = "Helpful advice and a clear treatment plan." },
    @{ id = 4; appointment = 9; patient = 3; rating = 4; comment = "The consultation started on time." }
)
foreach ($entry in $feedback) {
    $sql.Add("INSERT INTO feedback (id, appointment_id, patient_id, rating, comment, is_approved, is_hidden) VALUES ($($entry.id), $($entry.appointment), $($entry.patient), $($entry.rating), $(Sql $entry.comment), TRUE, FALSE);")
}

$notices = @(
    @{ id = 1; title = "Clinic opening hours"; content = "Outpatient services are available from 08:00 to 18:00 on weekdays." },
    @{ id = 2; title = "Online consultation guidance"; content = "Please join your online consultation from a quiet and private location." },
    @{ id = 3; title = "Payment options"; content = "Cash and card payments are accepted at the reception desk." },
    @{ id = 4; title = "Arrival reminder"; content = "Please arrive 15 minutes before a physical appointment." },
    @{ id = 5; title = "System test notice"; content = "This is realistic local test content and is not a hospital announcement." }
)
foreach ($notice in $notices) {
    $sql.Add("INSERT INTO notices (id, title, content, created_by, published_at, expires_at, is_active) VALUES ($($notice.id), $(Sql $notice.title), $(Sql $notice.content), 2, CURRENT_TIMESTAMP - INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '30 days', TRUE);")
}

$auditLogs = @(
    @{ id = 1; actor = 1; action = "SYSTEM_INITIALIZED"; type = "SYSTEM"; entity = $null },
    @{ id = 2; actor = 2; action = "NOTICE_CREATED"; type = "NOTICE"; entity = "1" },
    @{ id = 3; actor = 2; action = "PAYMENT_RECORDED"; type = "PAYMENT"; entity = "1" },
    @{ id = 4; actor = 3; action = "CONSULTATION_COMPLETED"; type = "CONSULTATION"; entity = "1" },
    @{ id = 5; actor = 5; action = "ACCOUNT_REGISTERED"; type = "USER"; entity = "5" },
    @{ id = 6; actor = 6; action = "APPOINTMENT_BOOKED"; type = "APPOINTMENT"; entity = "6" },
    @{ id = 7; actor = 4; action = "CONSULTATION_COMPLETED"; type = "CONSULTATION"; entity = "5" },
    @{ id = 8; actor = 7; action = "FEEDBACK_SUBMITTED"; type = "FEEDBACK"; entity = "2" },
    @{ id = 9; actor = 2; action = "SESSION_CREATED"; type = "SESSION"; entity = "9" },
    @{ id = 10; actor = 1; action = "LOCAL_TEST_DATA_LOADED"; type = "SYSTEM"; entity = $null }
)
foreach ($entry in $auditLogs) {
    $sql.Add("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, ip_address) VALUES ($($entry.id), $($entry.actor), $(Sql $entry.action), $(Sql $entry.type), $(SqlNullable $entry.entity), $(Sql '127.0.0.1'));")
}

$sql.Add("SELECT setval(pg_get_serial_sequence('users','id'), 10, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('patients','id'), 6, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('specialisations','id'), 5, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('doctors','id'), 2, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('rooms','id'), 4, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('sessions','id'), 10, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('appointments','id'), 10, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('payments','id'), 10, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('consultations','id'), 5, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('chat_messages','id'), 10, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('notifications','id'), 10, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('feedback','id'), 4, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('notices','id'), 5, TRUE);")
$sql.Add("SELECT setval(pg_get_serial_sequence('audit_logs','id'), 10, TRUE);")
$sql.Add("COMMIT;")

$psql = Find-PostgresTool "psql"
$previousPgPassword = $env:PGPASSWORD
if (-not $env:PGPASSWORD) {
    $securePassword = Read-Host "PostgreSQL password for '$AdminUser'" -AsSecureString
    $env:PGPASSWORD = (New-Object PSCredential("unused", $securePassword)).GetNetworkCredential().Password
}

$sqlPath = Join-Path ([IO.Path]::GetTempPath()) "medichannel-local-test-data-$([guid]::NewGuid()).sql"
try {
    $sql -join [Environment]::NewLine | Set-Content -LiteralPath $sqlPath -Encoding UTF8
    Write-Host "Resetting database '$Database' and loading encrypted local test data..."
    & $psql -h $HostName -p $Port -U $AdminUser -d $Database -v ON_ERROR_STOP=1 -f $sqlPath
    if ($LASTEXITCODE -ne 0) { throw "The local test data transaction failed; PostgreSQL rolled it back." }

    $counts = & $psql -h $HostName -p $Port -U $AdminUser -d $Database -v ON_ERROR_STOP=1 -At -c "SELECT 'users=' || count(*) FROM users UNION ALL SELECT 'patients=' || count(*) FROM patients UNION ALL SELECT 'doctors=' || count(*) FROM doctors UNION ALL SELECT 'sessions=' || count(*) FROM sessions UNION ALL SELECT 'appointments=' || count(*) FROM appointments UNION ALL SELECT 'payments=' || count(*) FROM payments UNION ALL SELECT 'consultations=' || count(*) FROM consultations UNION ALL SELECT 'chat_messages=' || count(*) FROM chat_messages UNION ALL SELECT 'notifications=' || count(*) FROM notifications UNION ALL SELECT 'feedback=' || count(*) FROM feedback UNION ALL SELECT 'notices=' || count(*) FROM notices UNION ALL SELECT 'audit_logs=' || count(*) FROM audit_logs;"
    if ($LASTEXITCODE -ne 0) { throw "Test data was inserted, but verification failed." }
    Write-Host "Database verification:"
    $counts | ForEach-Object { Write-Host "  $_" }
    Write-Host "Local test password for every account: DemoOnly!2026"
} finally {
    Remove-Item -LiteralPath $sqlPath -Force -ErrorAction SilentlyContinue
    if ($null -eq $previousPgPassword) {
        Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    } else {
        $env:PGPASSWORD = $previousPgPassword
    }
}
