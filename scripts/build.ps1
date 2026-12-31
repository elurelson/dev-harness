#requires -Version 7.0
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$git = Get-Command git -CommandType Application | Select-Object -First 1
& $git.Source --version
if ($LASTEXITCODE) { throw 'Git no disponible' }

$files = @(
    'README.md','AGENTS.md','docs/STATUS.md','docs/DECISIONS.md','docs/distribution.md','docs/origins.md',
    'docs/design/software-factory.md','docs/design/plan-v0.3.md',
    'docs/design/research-alternatives.md','docs/design/research-moelab.md',
    'method/route.md','method/continuity.md','method/standards.md','method/checks.md',
    'adapters/codex.md','adapters/antigravity.md','adapters/chatgpt.md',
    'skills/dev-harness/SKILL.md','examples/selection.md','evals/cases.md',
    'scripts/build.ps1','scripts/test.ps1','scripts/install.ps1'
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
"Build OK - $($files.Count) archivos requeridos, $links enlaces locales, PowerShell $($PSVersionTable.PSVersion)"
