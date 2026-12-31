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
