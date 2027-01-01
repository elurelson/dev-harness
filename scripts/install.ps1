#requires -Version 7.0
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Destination,
    [ValidatePattern('^(v[0-9]+(\.[0-9]+)+|[0-9a-fA-F]{40})$')]
    [string]$Revision = 'v0.1'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Destination)
if (Test-Path -LiteralPath $target) { throw "Destino existente, se conserva íntegro: $target" }
$parent = Split-Path $target
if (!(Test-Path -LiteralPath $parent -PathType Container)) { throw "Falta el directorio padre: $parent" }
$ref = if ($Revision.StartsWith('v')) { "refs/tags/$Revision" } else { $Revision }
$commit = git -C $root rev-parse --verify "$ref^{commit}"
if ($LASTEXITCODE) { throw "Revisión desconocida: $Revision" }

# Preparar junto al destino para poder publicar con un único movimiento sin reemplazo.
$temp = Join-Path $parent ('.dev-harness-' + [guid]::NewGuid().ToString('N'))
$zip = Join-Path $temp 'release.zip'
$stage = Join-Path $temp 'content'
New-Item -ItemType Directory -Path $temp | Out-Null
try {
    git -C $root archive --format=zip "--output=$zip" $commit
    if ($LASTEXITCODE) { throw 'No se pudo exportar la revisión' }
    [IO.Compression.ZipFile]::ExtractToDirectory($zip, $stage)
    [IO.File]::WriteAllText((Join-Path $stage 'REVISION'), $commit)
    # La copia exportada lleva su propio manifiesto: ruta con / -> SHA-256, excluyéndose a sí misma.
    $stageFull = Convert-Path $stage
    $hashes = [ordered]@{}
    foreach ($file in Get-ChildItem -LiteralPath $stage -Recurse -File -Force) {
        $relative = [IO.Path]::GetRelativePath($stageFull, $file.FullName).Replace('\','/')
        if ($relative -eq 'HASHES.json') { continue }
        $hashes[$relative] = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
    }
    [IO.File]::WriteAllText((Join-Path $stage 'HASHES.json'), ($hashes | ConvertTo-Json))
    [IO.Directory]::Move($stage, $target)
    "Instalado $commit en $target"
} finally {
    Remove-Item -LiteralPath $temp -Recurse -Force
}
