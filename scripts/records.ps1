#requires -Version 7.0
<#
Reúne en una carpeta los registros de entregas de varios proyectos (DH-15).
Uso: pwsh -NoProfile -File ./scripts/records.ps1 C:\ruta\proyecto1 C:\ruta\proyecto2
Solo lee los proyectos. Revisa todo antes de escribir y nunca pisa un registro distinto sin una fecha más nueva.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory, Position = 0, ValueFromRemainingArguments)][string[]]$Project,
    [string]$Destination = (Join-Path $HOME '.dev-harness/registros')
)
$ErrorActionPreference = 'Stop'
$unknown = 'desconocido'
$allowed = @{
    implementacion = 'completa','parcial','interrumpida','sin empezar'
    verificacion = 'verificada','parcial','fallida','sin verificar'
    revision = 'propia','independiente','pendiente'
    aceptacion = 'pendiente','aceptada','rechazada'
}
$texts = 'id','proyecto','base','arnes','herramienta','modelo','tipo','pedido'
$counts = 'intentos','intervenciones','correcciones'
$measures = 'cuota','minutos_usuario'

function Test-Record($Record, [string]$Name) {
    if ($Record -isnot [pscustomobject]) { return 'no es un objeto JSON' }
    $fields = $Record.PSObject.Properties.Name
    $required = @('formato','actualizado','cita_aceptacion','pruebas','pendientes') + $texts + $allowed.Keys + $counts + $measures
    $missing = $required | Where-Object { $_ -cnotin $fields } | Sort-Object
    if ($missing) { return "faltan campos: $($missing -join ', ')" }
    if ($Record.formato -isnot [long] -or $Record.formato -ne 1) { return 'formato no admitido' }
    foreach ($field in $texts) {
        if ($Record.$field -isnot [string] -or [string]::IsNullOrWhiteSpace($Record.$field)) { "$field debe tener texto" }
    }
    if ($Record.id -cnotmatch '^[a-z0-9][a-z0-9-]{7,79}$') { 'id admite minúsculas, números y guiones, de 8 a 80 caracteres' }
    elseif ($Record.id -cne $Name) { 'id debe coincidir con el nombre del archivo' }
    if ($Record.actualizado -isnot [datetime] -or $Record.actualizado.Kind -eq 'Unspecified') {
        'actualizado debe ser una fecha con zona horaria'
    }
    foreach ($field in $allowed.Keys) {
        if ($Record.$field -cnotin $allowed[$field]) { "$field admite: $($allowed[$field] -join ', ')" }
    }
    foreach ($field in $counts) {
        if ($Record.$field -cne $unknown -and ($Record.$field -isnot [long] -or $Record.$field -lt 0)) {
            "$field debe ser un entero o «$unknown»"
        }
    }
    foreach ($field in $measures) {
        $value = $Record.$field
        if ($value -is [string]) { if ([string]::IsNullOrWhiteSpace($value)) { "$field vacío, usá «$unknown»" } }
        elseif (($value -isnot [long] -and $value -isnot [double]) -or $value -lt 0) { "$field debe ser una medida o «$unknown»" }
    }
    if ($Record.pruebas -isnot [array]) { 'pruebas debe ser una lista' }
    if ($Record.pendientes -isnot [array]) { 'pendientes debe ser una lista' }
    foreach ($test in $Record.pruebas) {
        if ([string]::IsNullOrWhiteSpace($test.comando) -or $test.resultado -cnotin 'paso','fallo','sin ejecutar') {
            'cada prueba lleva comando y resultado (paso, fallo, sin ejecutar)'
        }
    }
    if ($Record.verificacion -ceq 'verificada') {
        if (!@($Record.pruebas).Count) { 'verificada sin ninguna prueba' }
        if (@($Record.pruebas).resultado -ccontains 'fallo') { 'verificada con una prueba fallida' }
        if (@($Record.pruebas).resultado -ccontains 'sin ejecutar') { 'verificada con una prueba sin ejecutar' }
    }
    if ($Record.aceptacion -cne 'pendiente' -and [string]::IsNullOrWhiteSpace($Record.cita_aceptacion)) {
        'aceptar o rechazar exige citar al usuario en cita_aceptacion'
    }
}

$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Destination)
$plans = [ordered]@{}
$problems = [Collections.Generic.List[string]]::new()
$same = 0
foreach ($root in $Project) {
    if (!(Test-Path -LiteralPath $root -PathType Container)) { $problems.Add("$root - no existe"); continue }
    $folder = Join-Path (Resolve-Path -LiteralPath $root).ProviderPath '.devharness/registros'
    if (!(Test-Path -LiteralPath $folder)) { "Sin registros: $root"; continue }
    foreach ($file in Get-ChildItem -LiteralPath $folder -Filter *.json -File) {
        try { $record = Get-Content -LiteralPath $file.FullName -Raw -Encoding utf8 | ConvertFrom-Json }
        catch { $problems.Add("$($file.FullName) - JSON inválido"); continue }
        $faults = @(Test-Record $record $file.BaseName)
        if ($faults) { $problems.Add("$($file.FullName) - $($faults -join '; ')"); continue }

        $id = $record.id
        $copies = @()
        $evidence = Join-Path $folder $id
        $conflict = $null
        if (Test-Path -LiteralPath $evidence -PathType Container) {
            $items = @(Get-Item -LiteralPath $evidence -Force) + @(Get-ChildItem -LiteralPath $evidence -Recurse -Force)
            if ($items | Where-Object LinkType) { $conflict = 'la evidencia contiene enlaces' }
            else {
                foreach ($item in $items | Where-Object { !$_.PSIsContainer }) {
                    $to = Join-Path $target $id ([IO.Path]::GetRelativePath($evidence, $item.FullName))
                    $planned = if ($plans.Contains($id)) { $plans[$id].Copies | Where-Object { $_.To -eq $to } }
                    if ($planned) {
                        if ((Get-FileHash -LiteralPath $planned.From).Hash -ne (Get-FileHash -LiteralPath $item.FullName).Hash) {
                            $conflict = "evidencia distinta entre copias: $($item.Name)"
                        }
                    }
                    elseif (!(Test-Path -LiteralPath $to)) { $copies += @{ From = $item.FullName; To = $to } }
                    elseif ((Get-FileHash -LiteralPath $to).Hash -ne (Get-FileHash -LiteralPath $item.FullName).Hash) {
                        $conflict = "la evidencia ya reunida es distinta: $($item.Name)"
                    }
                }
            }
        }
        $saved = Join-Path $target "$id.json"
        $write = $true
        # Se compara contra lo ya reunido y contra otra copia del mismo registro en esta corrida.
        $previous = if ($plans.Contains($id)) { $plans[$id].From } elseif (Test-Path -LiteralPath $saved) { $saved }
        if (!$conflict -and $previous) {
            if ((Get-FileHash -LiteralPath $previous).Hash -eq (Get-FileHash -LiteralPath $file.FullName).Hash) { $write = $false }
            else {
                $old = Get-Content -LiteralPath $previous -Raw -Encoding utf8 | ConvertFrom-Json
                $before = $old.actualizado.ToUniversalTime()
                $now = $record.actualizado.ToUniversalTime()
                if ($old.proyecto -cne $record.proyecto -or $old.base -cne $record.base) { $conflict = 'otro trabajo ya usa ese id' }
                elseif ($now -eq $before) { $conflict = 'mismo id y fecha con contenido distinto' }
                elseif ($now -lt $before) { $write = $false }
            }
        }
        if ($conflict) { $problems.Add("$($file.FullName) - $conflict"); continue }
        if ($plans.Contains($id)) {
            $plans[$id].Copies += $copies
            if ($write) { $plans[$id].From = $file.FullName }
        } elseif ($write -or $copies) {
            $plans[$id] = @{ From = $write ? $file.FullName : $saved; Copies = $copies }
        } else { $same++ }
    }
}

foreach ($id in $plans.Keys) {
    New-Item -ItemType Directory -Path $target -Force | Out-Null
    foreach ($copy in $plans[$id].Copies) {
        New-Item -ItemType Directory -Path (Split-Path $copy.To) -Force | Out-Null
        Copy-Item -LiteralPath $copy.From -Destination $copy.To
    }
    # El registro va al final y con un movimiento, para no dejar uno a medias.
    $saved = Join-Path $target "$id.json"
    if ($plans[$id].From -ne $saved) {
        $temp = "$saved.$([guid]::NewGuid().ToString('N')).tmp"
        Copy-Item -LiteralPath $plans[$id].From -Destination $temp
        [IO.File]::Move($temp, $saved, $true)
    }
}
"Reunidos o actualizados: $($plans.Count). Sin cambios: $same. Con problemas: $($problems.Count). Carpeta: $target"
if ($problems.Count) { throw "Registros sin reunir. No borres esas copias de trabajo.`n$($problems -join "`n")" }
