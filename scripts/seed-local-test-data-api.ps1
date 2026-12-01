[CmdletBinding()]
param(
    [string]$BaseUrl = "",
    [string]$AdminEmail = "",
    [string]$AdminPassword = "",
    [string]$TestPassword = "DemoOnly!2026"
)

# This seeder intentionally uses the public and authenticated application APIs.
# It exercises the same validation, encryption, ownership, audit and workflow
# rules as the real UI instead of writing application records directly to SQL.
$ErrorActionPreference = "Stop"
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

if (-not $BaseUrl) { $BaseUrl = Read-DotEnvValue "BACKEND_API_URL" }
if (-not $BaseUrl) { $BaseUrl = "http://localhost:8080" }
if (-not $AdminEmail) { $AdminEmail = Read-DotEnvValue "INITIAL_ADMIN_EMAIL" }
if (-not $AdminPassword) { $AdminPassword = Read-DotEnvValue "INITIAL_ADMIN_PASSWORD" }
if (-not $AdminEmail -or -not $AdminPassword) {
    throw "Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD in .env or pass -AdminEmail and -AdminPassword."
}

$BaseUrl = $BaseUrl.TrimEnd('/')

function Invoke-MediChannelApi(
    [string]$Method,
    [string]$Path,
    [Microsoft.PowerShell.Commands.WebRequestSession]$Session,
    [hashtable]$Body = $null
) {
    $request = @{
        Uri = "$BaseUrl/api$Path"
        Method = $Method
        WebSession = $Session
        ContentType = "application/json"
        Headers = @{ Accept = "application/json" }
        ErrorAction = "Stop"
    }
    if ($null -ne $Body) {
        $request.Body = $Body | ConvertTo-Json -Depth 10 -Compress
    }
    try {
        return Invoke-RestMethod @request
    } catch {
        $details = $_.ErrorDetails.Message
        if (-not $details) { $details = $_.Exception.Message }
        throw "API $Method $Path failed: $details"
    }
}

function ConvertTo-ApiArray([object]$value) {
    # Invoke-RestMethod represents an empty JSON array as $null. Do not count
    # that transport representation as one database record.
    if ($null -eq $value) { return @() }
    return @($value)
}

function New-LoginSession([string]$email, [string]$password) {
    $session = [Microsoft.PowerShell.Commands.WebRequestSession]::new()
    $response = Invoke-MediChannelApi "POST" "/auth/login" $session @{
        email = $email
        password = $password
    }
    return [pscustomobject]@{ Session = $session; User = $response.user }
}

function Find-User([object]$admin, [string]$email) {
    $page = Invoke-MediChannelApi "GET" "/admin/users?page=0&size=100" $admin.Session
    return @($page.content) | Where-Object { $_.email -eq $email } | Select-Object -First 1
}

function Ensure-Staff([object]$admin, [string]$name, [string]$email, [string]$role) {
    $existing = Find-User $admin $email
    if ($existing) { return $existing }
    return Invoke-MediChannelApi "POST" "/admin/users" $admin.Session @{
        fullName = $name
        email = $email
        temporaryPassword = $TestPassword
        role = $role
    }
}

function Ensure-Patient([string]$name, [string]$nic, [string]$dob, [string]$gender, [string]$phone, [string]$email, [string]$address, [string]$timeZone) {
    try {
        return New-LoginSession $email $TestPassword
    } catch {
        $registered = Invoke-MediChannelApi "POST" "/auth/register" $null @{
            fullName = $name
            nic = $nic
            dateOfBirth = $dob
            gender = $gender
            phone = $phone
            email = $email
            address = $address
            timeZone = $timeZone
            password = $TestPassword
        }
        return [pscustomobject]@{ Session = $null; User = $registered.user }
    }
}

Write-Host "Connecting to $BaseUrl..."
$admin = New-LoginSession $AdminEmail $AdminPassword
Write-Host "Authenticated as ADMIN: $($admin.User.email)"

# Sessions and appointments are deliberately checked before creation. The
# seeder is intended for a clean local dataset; silently adding another batch
# would make manual testing confusing and could hit scheduling constraints.
$existingSessions = ConvertTo-ApiArray (Invoke-MediChannelApi "GET" "/sessions" $admin.Session)
$existingAppointments = ConvertTo-ApiArray (Invoke-MediChannelApi "GET" "/appointments" $admin.Session)
if ($existingSessions.Count -gt 0 -or $existingAppointments.Count -gt 0) {
    if ($existingSessions.Count -eq 20 -and $existingAppointments.Count -eq 20) {
        Write-Host "The local API test dataset is already loaded (sessions=20, appointments=20). Nothing to do."
        exit 0
    }
    throw "The API seeder requires an empty local dataset. API currently reports sessions=$($existingSessions.Count), appointments=$($existingAppointments.Count). Clear/recreate the local database, restart the backend to bootstrap the admin, and run this script once."
}

# Create reference data through management APIs.
$specialisationRows = @(
    @{ name = "Cardiology"; description = "Heart and cardiovascular care" },
    @{ name = "Dermatology"; description = "Skin and related conditions" },
    @{ name = "Paediatrics"; description = "Medical care for children" },
    @{ name = "Neurology"; description = "Nervous system and brain care" },
    @{ name = "General Medicine"; description = "General health assessment and treatment" }
)
$specialisations = @{}
$existingSpecialisations = Invoke-MediChannelApi "GET" "/specialisations" $admin.Session
foreach ($item in $specialisationRows) {
    $found = @($existingSpecialisations) | Where-Object { $_.name -eq $item.name } | Select-Object -First 1
    if (-not $found) { $found = Invoke-MediChannelApi "POST" "/specialisations" $admin.Session $item }
    $specialisations[$item.name] = $found
}

$roomRows = @(
    @{ roomName = "Consultation Room 01"; location = "Ground Floor"; active = $true },
    @{ roomName = "Consultation Room 02"; location = "Ground Floor"; active = $true },
    @{ roomName = "Consultation Room 03"; location = "First Floor"; active = $true },
    @{ roomName = "Consultation Room 04"; location = "First Floor"; active = $true }
)
$rooms = @{}
$existingRooms = Invoke-MediChannelApi "GET" "/rooms" $admin.Session
foreach ($item in $roomRows) {
    $found = @($existingRooms) | Where-Object { $_.roomName -eq $item.roomName } | Select-Object -First 1
    if (-not $found) { $found = Invoke-MediChannelApi "POST" "/rooms" $admin.Session $item }
    $rooms[$item.roomName] = $found
}

$managerUser = Ensure-Staff $admin "Nadeesha Fernando" "manager.test@medichannel.local" "MANAGER"
$cashierUser = Ensure-Staff $admin "Chamara Perera" "cashier.test@medichannel.local" "CASHIER"
$pharmacyUser = Ensure-Staff $admin "Ishara Wijesinghe" "pharmacy.test@medichannel.local" "PHARMACY"
$doctorUsers = @(
    (Ensure-Staff $admin "Dr. Amara Perera" "doctor.amara@medichannel.local" "DOCTOR"),
    (Ensure-Staff $admin "Dr. Ravi Silva" "doctor.ravi@medichannel.local" "DOCTOR")
)
$manager = New-LoginSession "manager.test@medichannel.local" $TestPassword
$cashier = New-LoginSession "cashier.test@medichannel.local" $TestPassword

# Complete doctor profiles through the real doctor management API.
$doctorProfiles = @()
$activeDoctors = Invoke-MediChannelApi "GET" "/doctors/active" $admin.Session
$doctorDetails = @(
    @{ slmc = "SLMC-API-1001"; specialisation = "Cardiology"; qualifications = "MBBS, MD Cardiology"; years = 12; fee = 2500.00; bio = "Experienced cardiologist providing adult heart-care consultations." },
    @{ slmc = "SLMC-API-1002"; specialisation = "Dermatology"; qualifications = "MBBS, MD Dermatology"; years = 8; fee = 3000.00; bio = "Dermatologist focused on practical treatment and skin health." }
)
for ($i = 0; $i -lt $doctorUsers.Count; $i++) {
    $user = $doctorUsers[$i]
    $doctor = @($activeDoctors) | Where-Object { $_.userId -eq $user.id } | Select-Object -First 1
    if (-not $doctor) { throw "Doctor profile was not created for $($user.email)." }
    $detail = $doctorDetails[$i]
    $payload = @{
        userId = $user.id
        specialisationId = $specialisations[$detail.specialisation].id
        slmcNumber = $detail.slmc
        qualifications = $detail.qualifications
        experienceYears = $detail.years
        consultationFee = $detail.fee
        bio = $detail.bio
        active = $true
    }
    $doctorProfiles += Invoke-MediChannelApi "PUT" "/doctors/$($doctor.id)" $admin.Session $payload
}

# Register six patients through the public registration API. Registration
# creates encrypted profiles and an audit record exactly as the UI does.
$patientRows = @(
    @{ name = "Kasun Jayawardena"; nic = "199012345678"; dob = "1990-04-12"; gender = "Male"; phone = "0712345001"; email = "patient.kasun@medichannel.local"; address = "12 Lake Road, Colombo"; zone = "Asia/Colombo" },
    @{ name = "Madhavi Perera"; nic = "198856789012"; dob = "1988-11-03"; gender = "Female"; phone = "0712345002"; email = "patient.madhavi@medichannel.local"; address = "45 Temple Street, Kandy"; zone = "Asia/Colombo" },
    @{ name = "Tharindu Fernando"; nic = "199534567890"; dob = "1995-07-19"; gender = "Male"; phone = "0712345003"; email = "patient.tharindu@medichannel.local"; address = "8 Main Street, Galle"; zone = "Asia/Dubai" },
    @{ name = "Ayesha Khan"; nic = "199876543210"; dob = "1998-02-25"; gender = "Female"; phone = "0712345004"; email = "patient.ayesha@medichannel.local"; address = "21 Park Avenue, Negombo"; zone = "Europe/London" },
    @{ name = "Nimal de Silva"; nic = "198345678901"; dob = "1983-09-08"; gender = "Male"; phone = "0712345005"; email = "patient.nimal@medichannel.local"; address = "7 Station Road, Matara"; zone = "UTC" },
    @{ name = "Sithmi Gunasekara"; nic = "200167890123"; dob = "2001-12-14"; gender = "Female"; phone = "0712345006"; email = "patient.sithmi@medichannel.local"; address = "63 Hill Street, Kurunegala"; zone = "Australia/Sydney" }
)
$patients = @()
foreach ($item in $patientRows) {
    $login = Ensure-Patient $item.name $item.nic $item.dob $item.gender $item.phone $item.email $item.address $item.zone
    if (-not $login.Session) { $login = New-LoginSession $item.email $TestPassword }
    $profile = Invoke-MediChannelApi "GET" "/patients/me" $login.Session
    $patients += [pscustomobject]@{ Login = $login; Profile = $profile; Email = $item.email }
}

# Use a fixed business date so this fixture remains reproducible. Each doctor
# receives five historical and five future appointments; historical records
# use protected local-fixture endpoints because normal booking correctly
# rejects past sessions.
$today = [DateTime]::ParseExact("2026-12-01", "yyyy-MM-dd", $null)
$sessionPlans = @()
foreach ($doctorIndex in 0..1) {
    $roomName = if ($doctorIndex -eq 0) { "Consultation Room 01" } else { "Consultation Room 02" }
    $fee = if ($doctorIndex -eq 0) { 2500.00 } else { 3000.00 }
    foreach ($offset in 5..1) {
        $sessionPlans += @{ doctor = $doctorIndex; date = $today.AddDays(-$offset); start = "08:00:00"; end = "10:00:00"; type = "PHYSICAL"; room = $roomName; fee = $fee; historical = $true }
    }
    foreach ($offset in 1..5) {
        $sessionPlans += @{ doctor = $doctorIndex; date = $today.AddDays($offset); start = "08:00:00"; end = "10:00:00"; type = "PHYSICAL"; room = $roomName; fee = $fee; historical = $false }
    }
}
$sessions = @()
foreach ($plan in $sessionPlans) {
    $payload = @{
        doctorId = $doctorProfiles[$plan.doctor].id
        roomId = if ($plan.room) { $rooms[$plan.room].id } else { $null }
        sessionDate = $plan.date.ToString("yyyy-MM-dd")
        startTime = $plan.start
        endTime = $plan.end
        sessionType = $plan.type
        maxPatients = 10
        minutesPerPatient = 15
        consultationFee = $plan.fee
    }
    $sessionPath = if ($plan.historical) { "/local-fixtures/sessions" } else { "/sessions" }
    $session = Invoke-MediChannelApi "POST" $sessionPath $manager.Session $payload
    $session = Invoke-MediChannelApi "PATCH" "/sessions/$($session.id)/open" $manager.Session
    $sessions += $session
}

# Book one appointment in each session through the patient's own session. Past
# appointments use the protected fixture endpoint; future appointments use
# the normal patient booking API.
$appointmentRows = @()
for ($i = 0; $i -lt $sessions.Count; $i++) {
    $patient = $patients[$i % $patients.Count]
    $appointmentPath = if ($sessionPlans[$i].historical) { "/local-fixtures/appointments" } else { "/appointments" }
    $appointmentSession = if ($sessionPlans[$i].historical) { $manager.Session } else { $patient.Login.Session }
    $appointment = Invoke-MediChannelApi "POST" $appointmentPath $appointmentSession @{
        sessionId = $sessions[$i].id
        patientId = $patient.Profile.id
        reasonForVisit = @(
            "Routine health screening",
            "Follow-up consultation",
            "Recurring headache assessment",
            "Skin condition review",
            "Medication review"
        )[$i % 5]
    }
    $appointmentRows += [pscustomobject]@{ Appointment = $appointment; Patient = $patient; Session = $sessions[$i]; Historical = $sessionPlans[$i].historical; DoctorIndex = $sessionPlans[$i].doctor }
}

# Move selected appointments through valid workflow transitions and create
# encrypted consultation/chat records through doctor and patient APIs.
$doctorLogins = @(
    (New-LoginSession "doctor.amara@medichannel.local" $TestPassword),
    (New-LoginSession "doctor.ravi@medichannel.local" $TestPassword)
)
$completed = @()
for ($i = 0; $i -lt $appointmentRows.Count; $i++) {
    $row = $appointmentRows[$i]
    if ($row.Historical) {
        $null = Invoke-MediChannelApi "PATCH" "/manager/appointments/$($row.Appointment.id)/status" $manager.Session @{ appointmentStatus = "ARRIVED" }
        $null = Invoke-MediChannelApi "PATCH" "/sessions/$($row.Session.id)/start" $manager.Session
        $null = Invoke-MediChannelApi "PATCH" "/manager/appointments/$($row.Appointment.id)/status" $manager.Session @{ appointmentStatus = "IN_CONSULTATION" }
        $doctorSession = $doctorLogins[$row.DoctorIndex].Session
        $null = Invoke-MediChannelApi "POST" "/doctor/appointments/$($row.Appointment.id)/consultation/open" $doctorSession
        $leaveOpenForChat = $false
        $hasMedication = $i % 2 -eq 0
        # Build the collection before adding it to the request. PowerShell can
        # unwrap a one-item conditional result into an object, but the API
        # contract requires prescriptions to remain a JSON array.
        $prescriptions = @()
        if ($hasMedication) {
            $prescriptions += [ordered]@{
                name = "Amoxicillin"
                dosage = "500 mg"
                frequency = "Twice daily"
                duration = "7 days"
            }
        }
        $record = Invoke-MediChannelApi "PUT" "/doctor/appointments/$($row.Appointment.id)/consultation" $doctorSession @{
            diagnosisSummary = "Routine assessment completed"
            advice = "Continue the agreed care plan and return if symptoms change."
            prescriptions = $prescriptions
            consultationNotes = "Local API test consultation record."
            complete = -not $leaveOpenForChat
        }
        $completed += [pscustomobject]@{ Row = $row; Consultation = $record; Doctor = $doctorSession; LeaveOpenForChat = $leaveOpenForChat }
    }
}

# Create payments through the real cashier API. Every payment starts pending;
# a subset is then marked paid with both CASH and CARD to exercise cashier
# balance and report calculations.
for ($i = 0; $i -lt $appointmentRows.Count; $i++) {
    $row = $appointmentRows[$i]
    $payment = Invoke-MediChannelApi "POST" "/cashier/payments" $cashier.Session @{
        appointmentId = $row.Appointment.id
        amount = $row.Session.consultationFee
        paymentMethod = $null
        paymentStatus = "PENDING"
    }
    if ($i % 4 -ne 0) {
        $method = if ($i % 2 -eq 0) { "CASH" } else { "CARD" }
        Invoke-MediChannelApi "PUT" "/cashier/payments/$($payment.id)" $cashier.Session @{
            appointmentId = $row.Appointment.id
            amount = $row.Session.consultationFee
            paymentMethod = $method
            paymentStatus = "PAID"
        } | Out-Null
    }
}

# Add private chat messages before the first consultations become read-only,
# then complete those consultations through the doctor API.
foreach ($item in $completed | Where-Object { $_.LeaveOpenForChat }) {
    $consultationId = $item.Consultation.id
    Invoke-MediChannelApi "POST" "/doctor/consultations/$consultationId/messages" $item.Doctor @{ message = "Please continue monitoring your symptoms." } | Out-Null
    Invoke-MediChannelApi "POST" "/consultations/$consultationId/messages" $item.Row.Patient.Login.Session @{ message = "Thank you, doctor." } | Out-Null
    Invoke-MediChannelApi "PUT" "/doctor/appointments/$($item.Row.Appointment.id)/consultation" $item.Doctor @{
        diagnosisSummary = "Routine assessment completed"
        advice = "Continue the agreed care plan and return if symptoms change."
        prescriptions = @(, [ordered]@{
            name = "Amoxicillin"
            dosage = "500 mg"
            frequency = "Twice daily"
            duration = "7 days"
        })
        consultationNotes = "Local API test consultation record."
        complete = $true
    } | Out-Null
}

# Submit feedback for completed appointments and create manager notices.
foreach ($item in $completed | Select-Object -First 4) {
    Invoke-MediChannelApi "POST" "/feedback/appointments/$($item.Row.Appointment.id)" $item.Row.Patient.Login.Session @{ rating = 5; comment = "The consultation was clear and helpful." } | Out-Null
}
1..5 | ForEach-Object {
    Invoke-MediChannelApi "POST" "/manager/notices" $manager.Session @{
        title = "Local test notice $_"
        content = "This fictional notice was created through the MediChannel API for local testing."
        publishedDate = $today.ToString("yyyy-MM-dd")
        expiresDate = $today.AddDays(30).ToString("yyyy-MM-dd")
        active = $true
    } | Out-Null
}

Write-Host "API test data creation completed."
Write-Host "Created or reused: 12 users, 6 patient profiles, 2 doctors, 5 specialisations, 4 rooms, 20 sessions and 20 appointments (5 historical + 5 future per doctor), payments, consultations, notifications, feedback and notices."
Write-Host "Every seeded account password: $TestPassword"
