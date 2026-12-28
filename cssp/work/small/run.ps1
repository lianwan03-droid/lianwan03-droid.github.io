$ErrorActionPreference = 'Stop'
& python "$PSScriptRoot/make.py" @args
if ($LASTEXITCODE -ne 0) {throw "Render failed ($LASTEXITCODE)"}
