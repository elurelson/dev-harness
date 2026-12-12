#requires -Version 7.0
[CmdletBinding()]
param([string]$PromptStudio)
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
    foreach ($start in $entry,$skill) { Assert-Contains $start 'continuity.md)' }
    Assert-Contains $skill '../../method/route.md)'
    $example = "$copy/examples/selection.md"
    Assert-Contains $example '../method/route.md)'
    Assert-Contains $example '../skills/dev-harness/SKILL.md)'
    $request = (Get-Content -LiteralPath $example | Where-Object { $_.StartsWith('> Consultá la tríada') })
    if (!$request) { throw 'Falta encargo' }
    Assert-Contains "$copy/evals/cases.md" $request
    'OK - rutas documentales y mismo encargo de ida'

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

if ($PromptStudio) {
    $sources = @{
        'AGENTS.md' = 'Prompt Studio'
        'docs/DECISIONS.md' = '2026-12-12 · Revisión aprobada.'
        'docs/STATUS.md' = 'Rama 6.3 revisada'
        'docs/MODEL-GUIDANCE-AUDIT.md' = 'Las 12 salidas'
        'docs/HARNESS-RESEARCH.md' = 'Dos ciclos de corrección'
        'docs/DEV-HARNESS-V0.1.md' = 'C:\dev\dev-harness'
        'docs/PRODUCT-AUDIT.md' = $request
        'docs/HARNESS-DISTRIBUTION.md' = 'Prueba de activación progresiva'
        'src/PromptStudio.Core/Services/PromptCompiler.cs' = 'Modelo y esfuerzo recomendados:'
        'src/PromptStudio.Core/Services/ChatGptBridgePolicy.cs' = 'StripTrailingMetaCard'
        'src/PromptStudio.Core/Services/DocumentLoader.cs' = 'CountLines'
    }
    $origins = Join-Path $root 'docs/origins.md'
    $base = git -C $PromptStudio rev-parse --verify HEAD
    if ($LASTEXITCODE) { throw 'No se pudo identificar el proyecto de referencia' }
    Assert-Contains $origins $base
    foreach ($file in $sources.Keys) {
        $path = Join-Path $PromptStudio $file
        Assert-Contains $path $sources[$file]
        $hash = (Get-FileHash -LiteralPath $path).Hash
        "$file $hash"
        Assert-Contains $origins "| $(Split-Path $file -Leaf) | $($hash.Substring(0,16)) |"
    }
    'OK - referencias externas del caso, solo lectura'
}
'Suite determinista OK'
