param([string]$BrowserPath, [string]$OutputDirectory = $PSScriptRoot)

$ErrorActionPreference = "Stop"
if (!$BrowserPath) {
    $BrowserPath = @(
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
    ) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
}
if (!$BrowserPath) { throw "Pass -BrowserPath with the path to Chrome or Edge." }
$output = [IO.Directory]::CreateDirectory($OutputDirectory).FullName
$tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$work = [IO.Directory]::CreateDirectory((Join-Path $tempRoot ("ssn-marketplace-" + [guid]::NewGuid().ToString("N")))).FullName
try {
    $templatePath = Join-Path $PSScriptRoot "artwork.html"
    $template = [IO.File]::ReadAllText($templatePath)
    $templateUrl = [Uri]::new($templatePath).AbsoluteUri
    $layoutDir = Join-Path $PSScriptRoot "../plugin/layouts"
    $chat = [IO.File]::ReadAllText((Join-Path $layoutDir "chat-feed.json"))
    $timer = [IO.File]::ReadAllText((Join-Path $layoutDir "timer.json"))
    $template = $template.Replace('<meta charset="utf-8">', "<meta charset='utf-8'><base href='$templateUrl'><script>const chatLayout=$chat, timerLayout=$timer;</script>")
    $page = Join-Path $work "artwork.html"
    [IO.File]::WriteAllText($page, $template)
    $url = [Uri]::new($page).AbsoluteUri
    Add-Type -AssemblyName System.Drawing
    foreach ($name in @("app-icon","thumbnail","gallery-featured","gallery-controls","gallery-dials","gallery-setup")) {
        $width, $height = if ($name -eq "app-icon") { 288, 288 } else { 1920, 960 }
        $png = Join-Path $work "$name.png"
        $arguments = @("--headless=new", "--disable-gpu", "--hide-scrollbars", "--disable-extensions",
            "--disable-background-networking", "--no-first-run", "--renderer-process-limit=2",
            "--allow-file-access-from-files", "--force-device-scale-factor=1",
            "--user-data-dir=`"$work/profile`"", "--window-size=$width,$height", "--virtual-time-budget=2500",
            "--screenshot=`"$png`"", "`"$url#$name`"")
        $process = Start-Process -FilePath $BrowserPath -ArgumentList $arguments -WindowStyle Hidden -Wait -PassThru
        if ($process.ExitCode -ne 0 -or !(Test-Path -LiteralPath $png)) { throw "Could not render $name." }
        $image = [Drawing.Image]::FromFile($png)
        try {
            if ($image.Width -ne $width -or $image.Height -ne $height) { throw "Unexpected image size for $name." }
        } finally { $image.Dispose() }
        Copy-Item -LiteralPath $png -Destination (Join-Path $output "$name.png") -Force
    }
} finally {
    if ([IO.Path]::GetDirectoryName($work) -eq $tempRoot.TrimEnd('\') -and [IO.Path]::GetFileName($work) -match '^ssn-marketplace-[a-f0-9]{32}$') {
        Remove-Item -LiteralPath $work -Recurse -Force
    }
}
