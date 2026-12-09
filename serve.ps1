param(
  [int]$Port = 8080
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$prefix = "http://localhost:$Port/"

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
  '.woff2'= 'font/woff2'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Host "========================================================"
Write-Host " ATELIER FRESCO QR Menu Local Server"
Write-Host " Customer Menu : http://localhost:$Port/"
Write-Host " Admin Editor  : http://localhost:$Port/admin.html"
Write-Host " Press Ctrl+C to stop."
Write-Host "========================================================"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $urlPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath)

      # Local-only Admin Save Endpoint
      if ($request.HttpMethod -eq 'POST' -and $urlPath -eq '/api/save-menu') {
        $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
        $body = $reader.ReadToEnd()
        $reader.Close()

        # Validate JSON before writing
        $null = $body | ConvertFrom-Json

        $targetPath = Join-Path $root 'data\flavors.json'
        [System.IO.File]::WriteAllText($targetPath, $body, [System.Text.UTF8Encoding]::new($false))

        $okBytes = [System.Text.Encoding]::UTF8.GetBytes('{"status":"ok"}')
        $response.StatusCode = 200
        $response.ContentType = 'application/json; charset=utf-8'
        $response.ContentLength64 = $okBytes.Length
        $response.OutputStream.Write($okBytes, 0, $okBytes.Length)
        continue
      }

      if ($urlPath -eq '/' -or [string]::IsNullOrWhiteSpace($urlPath)) {
        $urlPath = '/index.html'
      }

      $relativePath = $urlPath.TrimStart('/').Replace('/', '\')
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $root $relativePath))

      # Prevent directory traversal outside project root
      if (-not $fullPath.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
        continue
      }

      if (-not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
        $response.StatusCode = 404
        $notFound = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
        $response.ContentType = 'text/plain; charset=utf-8'
        $response.ContentLength64 = $notFound.Length
        $response.OutputStream.Write($notFound, 0, $notFound.Length)
        continue
      }

      $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
      $bytes = [System.IO.File]::ReadAllBytes($fullPath)

      $response.StatusCode = 200
      $response.ContentType = $contentType
      $response.Headers.Add('Cache-Control', 'no-cache')
      $response.ContentLength64 = $bytes.Length
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
    catch {
      $response.StatusCode = 500
      $errBytes = [System.Text.Encoding]::UTF8.GetBytes("Server Error: $($_.Exception.Message)")
      $response.ContentType = 'text/plain; charset=utf-8'
      $response.ContentLength64 = $errBytes.Length
      $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
    }
    finally {
      $response.OutputStream.Close()
    }
  }
}
finally {
  $listener.Stop()
  $listener.Close()
}
