#requires -Version 7.0
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
& "$PSScriptRoot/build.ps1"

function Assert-Failure([scriptblock]$Action, [string]$Expected) {
    try { & $Action }
    catch {
        if ($_.Exception.Message -like "*$Expected*") { return }
        throw
    }
    throw "Se esperaba rechazo por $Expected"
}
function Assert-Contains([string]$Path, [string]$Value) {
    if (!(Get-Content -LiteralPath $Path -Raw).Contains($Value)) { throw "Falta $Value en $Path" }
}

# La suite se ejecuta desde el repositorio, contra una revisión local explícita.
$commit = git -C $root rev-parse --verify HEAD
if ($LASTEXITCODE) { throw 'Se necesita un commit local para probar la distribución' }
$lab = Join-Path $root ('.test-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $lab | Out-Null
try {
    $install = Join-Path $PSScriptRoot 'install.ps1'
    $copy = Join-Path $lab 'copia aislada'
    Assert-Failure { & $install $copy -Revision 'v999999.999999' 2>$null } 'Revisión desconocida'
    if (Test-Path -LiteralPath $copy) { throw 'Instalación parcial' }
    & $install $copy -Revision $commit
    if ((Get-Content -LiteralPath "$copy/REVISION" -Raw) -ne $commit) { throw 'Versión incorrecta' }
    & "$copy/scripts/build.ps1"

    $entry = "$copy/method/route.md"
    $skill = "$copy/skills/dev-harness/SKILL.md"
    Assert-Contains $entry 'continuity.md)'
    Assert-Contains $skill '../../method/route.md)'
    foreach ($tool in 'codex','antigravity','claude') {
        Assert-Contains "$copy/adapters/$tool.md" 'H/skills/dev-harness/SKILL.md'
    }
    'OK - las entradas llevan al mismo método'

    # Cada control debe fallar por su propio motivo y volver a pasar al deshacer el cambio.
    $delivery = "$copy/method/delivery.md"
    $changes = @(
        @{ File = $entry; Edit = { param($text) $text + ('palabra ' * 400) }; Error = 'Límite de palabras superado en consulta' }
        @{ File = $delivery; Edit = { param($text) $text + ('palabra ' * 900) }; Error = 'Límite de palabras superado en implementación' }
        @{ File = $delivery; Edit = { param($text) $text.Replace('Conservá lo de origen incierto', 'Borrá lo de origen incierto') }; Error = 'Garantía sin respaldo: DH-09.4' }
        @{ File = "$copy/docs/guarantees.md"; Edit = { param($text) $text -replace '(?m)^\| DH-07 .*\n', '' }; Error = 'Garantía sin fila: DH-07' }
        @{ File = "$copy/method/record.json"; Edit = { param($text) $text + '}' }; Error = 'JSON inválido' }
    )
    foreach ($change in $changes) {
        $original = [IO.File]::ReadAllText($change.File)
        [IO.File]::WriteAllText($change.File, (& $change.Edit $original))
        Assert-Failure { & "$copy/scripts/build.ps1" } $change.Error
        [IO.File]::WriteAllText($change.File, $original)
    }
    Set-Content -LiteralPath "$copy/method/extra.md" -Value 'guía suelta'
    Assert-Failure { & "$copy/scripts/build.ps1" } 'Guía sin declarar'
    Remove-Item -LiteralPath "$copy/method/extra.md"
    & "$copy/scripts/build.ps1"
    'OK - límites, garantías y guías sin declarar'

    # Integridad de la exportación: informa la ruta, conserva los cambios y tolera archivos agregados.
    Set-Content -LiteralPath "$copy/nota.md" -Value 'nota propia'
    & "$copy/scripts/build.ps1"
    Remove-Item -LiteralPath "$copy/nota.md"
    $edited = "$copy/evals/cases.md"
    $original = [IO.File]::ReadAllBytes($edited)
    Add-Content -LiteralPath $edited -Value 'cambio propio'
    $before = (Get-FileHash -LiteralPath $edited).Hash
    Assert-Failure { & "$copy/scripts/build.ps1" } 'modificados: evals/cases.md'
    if ((Get-FileHash -LiteralPath $edited).Hash -ne $before) { throw 'El build alteró la edición' }
    [IO.File]::WriteAllBytes($edited, $original)
    foreach ($case in @(
        @{ File = '.gitattributes'; Error = 'faltantes: .gitattributes' }
        @{ File = 'REVISION'; Error = 'faltantes: REVISION' }
        @{ File = 'HASHES.json'; Error = 'sin HASHES.json' }
    )) {
        $aside = Join-Path $lab 'apartado'
        Move-Item -LiteralPath "$copy/$($case.File)" -Destination $aside
        Assert-Failure { & "$copy/scripts/build.ps1" } $case.Error
        if (Test-Path -LiteralPath "$copy/$($case.File)") { throw "El build repuso $($case.File)" }
        Move-Item -LiteralPath $aside -Destination "$copy/$($case.File)"
    }
    & "$copy/scripts/build.ps1"
    'OK - copias intactas, editadas e incompletas'

    # Registros: la plantilla publicada debe ser válida y cada defecto debe rechazarse por su motivo.
    $collect = "$copy/scripts/records.ps1"
    $work = Join-Path $lab 'proyecto con espacios'
    $store = Join-Path $lab 'reunidos'
    $folder = "$work/.devharness/registros"
    $id = '20261230-proyecto-tema-a1b2'
    New-Item -ItemType Directory -Path "$folder/$id" -Force | Out-Null
    $template = [IO.File]::ReadAllText("$copy/method/record.json")
    $source = "$folder/$id.json"
    $saved = "$store/$id.json"
    [IO.File]::WriteAllText("$folder/$id/captura.txt", 'evidencia')

    $invalid = @(
        @{ From = '"intentos": 1,'; To = ''; Error = 'faltan campos: intentos' }
        @{ From = '"cuota": "desconocido"'; To = '"cuota": null'; Error = 'cuota debe ser una medida' }
        @{ From = '"intervenciones": 0'; To = '"intervenciones": -1'; Error = 'intervenciones debe ser un entero' }
        @{ From = '"verificacion": "parcial"'; To = '"verificacion": "ok"'; Error = 'verificacion admite' }
        @{ From = '"aceptacion": "pendiente"'; To = '"aceptacion": "aceptada"'; Error = 'exige citar al usuario' }
        @{ From = '"formato": 1'; To = '"formato": 2'; Error = 'formato no admitido' }
        @{ From = '-03:00'; To = ''; Error = 'fecha con zona horaria' }
        @{ From = 'tema-a1b2'; To = 'otro-a1b2'; Error = 'coincidir con el nombre' }
    )
    foreach ($case in $invalid) {
        if (!$template.Contains($case.From)) { throw "La plantilla cambió: $($case.From)" }
        [IO.File]::WriteAllText($source, $template.Replace($case.From, $case.To))
        Assert-Failure { & $collect $work -Destination $store } $case.Error
    }
    $verified = $template.Replace('"verificacion": "parcial"', '"verificacion": "verificada"')
    [IO.File]::WriteAllText($source, $verified.Replace('"resultado": "paso"', '"resultado": "fallo"'))
    Assert-Failure { & $collect $work -Destination $store } 'verificada con una prueba fallida'
    [IO.File]::WriteAllText($source, '{')
    Assert-Failure { & $collect $work -Destination $store } 'JSON inválido'
    if (Test-Path -LiteralPath $store) { throw 'Un registro inválido dejó archivos' }

    [IO.File]::WriteAllText($source, $template)
    & $collect $work -Destination $store
    if ((Get-Content -LiteralPath $saved -Raw | ConvertFrom-Json).cuota -cne 'desconocido') { throw 'Se perdió «desconocido»' }
    if ([IO.File]::ReadAllText("$store/$id/captura.txt") -cne 'evidencia') { throw 'Falta la evidencia' }
    $again = & $collect $work -Destination $store
    if ($again -notlike '*actualizados: 0. Sin cambios: 1*' -or @(Get-ChildItem $store -File).Count -ne 1) { throw 'La segunda corrida duplicó' }

    # Una aceptación posterior actualiza. Una copia vieja o de igual fecha no pisa.
    $accepted = $template.Replace('"aceptacion": "pendiente"', '"aceptacion": "aceptada"').Replace('"cita_aceptacion": ""', '"cita_aceptacion": "Aprobado"').Replace('T21:00', 'T22:00')
    [IO.File]::WriteAllText($source, $accepted)
    & $collect $work -Destination $store
    if ([IO.File]::ReadAllText($saved) -cne $accepted) { throw 'No se actualizó la aceptación' }
    [IO.File]::WriteAllText($source, $template)
    & $collect $work -Destination $store
    if ([IO.File]::ReadAllText($saved) -cne $accepted) { throw 'Una copia vieja pisó la nueva' }
    [IO.File]::WriteAllText($source, $accepted.Replace('"intentos": 1', '"intentos": 2'))
    Assert-Failure { & $collect $work -Destination $store } 'mismo id y fecha'
    [IO.File]::WriteAllText($source, $accepted.Replace('"proyecto": "nombre"', '"proyecto": "ajeno"').Replace('T22:00', 'T23:00'))
    Assert-Failure { & $collect $work -Destination $store } 'otro trabajo ya usa ese id'
    [IO.File]::WriteAllText($source, $accepted)
    [IO.File]::WriteAllText("$folder/$id/captura.txt", 'otra')
    Assert-Failure { & $collect $work -Destination $store } 'evidencia ya reunida es distinta'
    if ([IO.File]::ReadAllText($saved) -cne $accepted -or [IO.File]::ReadAllText("$store/$id/captura.txt") -cne 'evidencia') { throw 'Un conflicto modificó lo reunido' }

    # Dos copias del mismo trabajo en una corrida: queda la más nueva, en cualquier orden.
    $other = Join-Path $lab 'worktree'
    New-Item -ItemType Directory -Path "$other/.devharness/registros" -Force | Out-Null
    [IO.File]::WriteAllText("$folder/$id/captura.txt", 'evidencia')
    [IO.File]::WriteAllText("$other/.devharness/registros/$id.json", $template)
    foreach ($order in @($work, $other), @($other, $work)) {
        $fresh = Join-Path $lab ([guid]::NewGuid().ToString('N'))
        pwsh -NoProfile -File $collect @order -Destination $fresh
        if ($LASTEXITCODE -or [IO.File]::ReadAllText("$fresh/$id.json") -cne $accepted) { throw 'Orden de copias mal resuelto' }
    }

    New-Item -ItemType Directory -Path "$other/.devharness/registros/$id" | Out-Null
    [IO.File]::WriteAllText("$other/.devharness/registros/$id/captura.txt", 'distinta')
    $fresh = Join-Path $lab 'evidencia en conflicto'
    Assert-Failure { & $collect $work $other -Destination $fresh } 'evidencia distinta entre copias'
    if ([IO.File]::ReadAllText("$fresh/$id/captura.txt") -cne 'evidencia') { throw 'Una copia pisó la evidencia de otra' }

    # Con el .gitignore indicado en la guía, Git no ve los registros.
    git -C $work init --quiet
    [IO.File]::WriteAllText("$work/.devharness/.gitignore", '*')
    if (git -C $work status --porcelain --untracked-files=all) { throw 'Git ve los registros' }
    'OK - registros válidos, rechazos, actualización, conflictos y exclusión de Git'

    $local = "$copy/nota local.md"
    Add-Content -LiteralPath $entry -Value '[edición local](ausente.md)'
    Set-Content -LiteralPath $local -Value 'borrador'
    $before = (Get-FileHash -LiteralPath $entry,$local).Hash -join ','
    Assert-Failure { & $install $copy -Revision $commit } 'Destino existente'
    if ($before -ne ((Get-FileHash -LiteralPath $entry,$local).Hash -join ',')) { throw 'Edición alterada' }
    Assert-Failure { & "$copy/scripts/build.ps1" } 'Referencia inválida'
    'OK - revisión inexistente, reinstalación protegida y detección de enlace roto'

    $clean = Join-Path $lab 'recuperada'
    & $install $clean -Revision $commit
    if ((Get-FileHash "$clean/method/route.md").Hash -eq (Get-FileHash $entry).Hash) { throw 'Contaminación entre copias' }
    & "$clean/scripts/build.ps1"
    'OK - recuperación separada'
} finally {
    Remove-Item -LiteralPath $lab -Recurse -Force
}

'Suite determinista OK'
