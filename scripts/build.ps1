#requires -Version 7.0
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$git = Get-Command git -CommandType Application | Select-Object -First 1
& $git.Source --version
if ($LASTEXITCODE) { throw 'Git no disponible' }

$files = @(
    'README.md','AGENTS.md','docs/STATUS.md','docs/DECISIONS.md','docs/guarantees.md','docs/distribution.md',
    'docs/FACTORY.md','docs/NOCHE-2026-12-31.md','docs/INFORME-2026-12-31.md','docs/HANDOFF-2026-12-31.md','docs/entrega.json','evals/recuperacion.md',
    'docs/design/software-factory.md','docs/design/plan-v0.3.md',
    'docs/design/research-alternatives.md','docs/design/research-moelab.md',
    'docs/archive/origins.md','docs/archive/selection.md','docs/archive/cases-v0.2.md','docs/archive/status-v0.2.md',
    'method/route.md','method/design.md','method/delivery.md','method/continuity.md','method/record.json',
    'adapters/codex.md','adapters/antigravity.md','adapters/claude.md','adapters/chatgpt.md',
    'skills/dev-harness/SKILL.md','examples/delivery.md','examples/mandato.json','examples/backlog.json','evals/cases.md',
    'scripts/build.ps1','scripts/test.ps1','scripts/install.ps1','scripts/records.ps1',
    'docs/registro.md','docs/backlog.json',
    'factory/package.json','factory/tsconfig.json','factory/cli.ts','factory/factory.ts','factory/events.ts','factory/mandate.ts',
    'factory/backlog.ts','factory/state.ts','factory/verify.ts','factory/git.ts','factory/quota.ts','factory/report.ts',
    'factory/threads.ts','factory/tests/threads.test.ts','factory/tests/lab.ts','factory/tests/events.test.ts','factory/tests/factory.test.ts','factory/tests/cli.test.ts',
    'factory/lock.ts','factory/history.ts','factory/tests/history.test.ts','factory/tests/continuity.test.ts','factory/tests/adversarial.test.ts','factory/tests/adversarial-2.test.ts','factory/tests/adversarial-3.test.ts','factory/tests/adversarial-4.test.ts','factory/tests/adversarial-5.test.ts','factory/tests/adversarial-6.test.ts','factory/tests/adversarial-7.test.ts','factory/tests/contrato.json','factory/tests/contrato.test.ts','factory/vara.ts','factory/tests/vara.test.ts','factory/node.ts','factory/tests/node.test.ts','factory/copy.ts','factory/tests/copy.test.ts'
)
$links = 0
foreach ($file in $files) {
    $path = Join-Path $root $file
    if (!(Test-Path -LiteralPath $path -PathType Leaf)) { throw "Falta $file" }
    $body = Get-Content -LiteralPath $path -Raw -Encoding utf8
    if ([string]::IsNullOrWhiteSpace($body)) { throw "Archivo vacío $file" }
    if ($file.EndsWith('.ps1')) {
        $errors = $null
        [void][Management.Automation.Language.Parser]::ParseFile($path, [ref]$null, [ref]$errors)
        if ($errors) { throw "$file - $errors" }
        continue
    }
    if ($file.EndsWith('.ts')) { continue }
    if ($file.EndsWith('.json')) {
        try { [void]($body | ConvertFrom-Json) } catch { throw "JSON inválido en $file" }
        continue
    }
    if ($file.EndsWith('SKILL.md') -and $body -cnotmatch '\A---\r?\nname: dev-harness\r?\ndescription: [^\r\n]+\r?\n---\r?\n') {
        throw 'Cabecera de dev-harness inválida'
    }
    foreach ($link in [regex]::Matches($body, '\]\(([^)]+)\)')) {
        if ($link.Groups[1].Value -match '^https?://' -and !$file.StartsWith('method/')) { continue }
        $target = [IO.Path]::GetFullPath($link.Groups[1].Value, (Split-Path $path))
        $relative = [IO.Path]::GetRelativePath($root, $target).Replace('\','/')
        if ($relative -cnotin $files) { throw "Referencia inválida en $file a $relative" }
        if ($file.StartsWith('method/') -and !$relative.StartsWith('method/')) {
            throw "El método debe poder consultarse por separado: $relative"
        }
        $links++
    }
}

# Una guía sin declarar quedaría fuera de los límites y de la revisión de enlaces.
foreach ($item in Get-ChildItem -LiteralPath (Join-Path $root 'method') -Recurse -File) {
    $name = [IO.Path]::GetRelativePath($root, $item.FullName).Replace('\','/')
    if ($name -cnotin $files) { throw "Guía sin declarar en el build: $name" }
}

# DH-14: se limita lo que lee cada recorrido, no solo el total.
function Get-WordCount([string[]]$Names) {
    $sum = 0
    foreach ($name in $Names) {
        $sum += [regex]::Matches((Get-Content -LiteralPath (Join-Path $root $name) -Raw -Encoding utf8), '\S+').Count
    }
    $sum
}
$method = $files | Where-Object { $_.StartsWith('method/') }
$routes = @(
    @{ Name = 'consulta'; Limit = 650; Files = 'skills/dev-harness/SKILL.md','method/route.md' }
    @{ Name = 'implementación'; Limit = 2000; Files = 'skills/dev-harness/SKILL.md','method/route.md','method/design.md','method/delivery.md','method/record.json' }
    @{ Name = 'método completo'; Limit = 2800; Files = $method }
)
foreach ($route in $routes) {
    $words = Get-WordCount $route.Files
    if ($words -gt $route.Limit) { throw "Límite de palabras superado en $($route.Name): $words de $($route.Limit)" }
    "Palabras en $($route.Name): $words de $($route.Limit)"
}

# DH-14: cada regla conservada debe seguir teniendo su pasaje en la guía.
$rules = @('DH-05','DH-06','DH-07','DH-08')
$rules += 1..4 | ForEach-Object { "DH-09.$_"; "DH-10.$_"; "DH-12.$_" }
$rules += 1..3 | ForEach-Object { "DH-11.$_" }
$rules += 1..5 | ForEach-Object { "DH-13.$_" }
$matrix = Get-Content -LiteralPath (Join-Path $root 'docs/guarantees.md') -Raw -Encoding utf8
$found = foreach ($row in [regex]::Matches($matrix, '(?m)^\| (DH-[\d.]+) \| \[\w+\]\(\.\./(method/\w+\.md)\) \| «([^»]+)» \|')) {
    $guide = Get-Content -LiteralPath (Join-Path $root $row.Groups[2].Value) -Raw -Encoding utf8
    if (!$guide.Contains($row.Groups[3].Value)) {
        throw "Garantía sin respaldo: $($row.Groups[1].Value) en $($row.Groups[2].Value)"
    }
    $row.Groups[1].Value
}
foreach ($rule in $rules) { if ($rule -cnotin $found) { throw "Garantía sin fila: $rule" } }
"Garantías de v0.2 con respaldo: $($rules.Count)"

# Copia exportada: verificar que lo declarado en HASHES.json sigue íntegro.
$hasRevision = Test-Path -LiteralPath (Join-Path $root 'REVISION')
$hasHashes = Test-Path -LiteralPath (Join-Path $root 'HASHES.json')
if ($hasRevision -or $hasHashes) {
    $hashesPath = Join-Path $root 'HASHES.json'
    if (!$hasHashes) { throw 'Copia exportada sin HASHES.json' }
    $expected = @{}
    foreach ($property in (Get-Content -LiteralPath $hashesPath -Raw -Encoding utf8 | ConvertFrom-Json).PSObject.Properties) {
        $expected[$property.Name] = [string]$property.Value
    }
    $changed = [Collections.Generic.List[string]]::new()
    $missing = [Collections.Generic.List[string]]::new()
    foreach ($entry in $expected.GetEnumerator()) {
        $path = Join-Path $root $entry.Key.Replace('/', [IO.Path]::DirectorySeparatorChar)
        if (!(Test-Path -LiteralPath $path -PathType Leaf)) {
            $missing.Add($entry.Key)
            continue
        }
        if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $entry.Value) { $changed.Add($entry.Key) }
    }
    $problems = @()
    if ($changed.Count) { $problems += "modificados: $($changed -join ', ')" }
    if ($missing.Count) { $problems += "faltantes: $($missing -join ', ')" }
    if ($problems) { throw "Copia exportada incompleta o alterada - $($problems -join '; ')" }
}
"Build OK - $($files.Count) archivos requeridos, $links enlaces locales, PowerShell $($PSVersionTable.PSVersion)"
