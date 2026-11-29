$ErrorActionPreference = "Stop"
$root = "C:\Users\HP\codequest"
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 4173)
$listener.Start()
Write-Host "Serving $root at http://127.0.0.1:4173"

while ($true) {
  $client = $listener.AcceptTcpClient()
  $stream = $client.GetStream()
  try {
    $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
    $requestLine = $reader.ReadLine()
    if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
    while ($true) {
      $line = $reader.ReadLine()
      if ([string]::IsNullOrEmpty($line)) { break }
    }

    $target = ($requestLine -split ' ')[1]
    $target = $target.Split('?')[0]
    if ($target -eq '/') { $target = '/index.html' }
    $relative = [System.Uri]::UnescapeDataString($target).TrimStart('/') -replace '/', '\'
    $file = [System.IO.Path]::GetFullPath((Join-Path $root $relative))

    if ($file.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ext = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
      $mime = 'application/octet-stream'
      switch ($ext) {
        '.html' { $mime = 'text/html; charset=utf-8' }
        '.css'  { $mime = 'text/css; charset=utf-8' }
        '.js'   { $mime = 'text/javascript; charset=utf-8' }
        '.svg'  { $mime = 'image/svg+xml' }
        '.png'  { $mime = 'image/png' }
      }
      $head = "HTTP/1.1 200 OK`r`nContent-Type: $mime`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
      $hb = [System.Text.Encoding]::ASCII.GetBytes($head)
      $stream.Write($hb, 0, $hb.Length)
      $stream.Write($bytes, 0, $bytes.Length)
    } else {
      $bytes = [System.Text.Encoding]::UTF8.GetBytes('Not found')
      $head = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain`r`nContent-Length: $($bytes.Length)`r`nConnection: close`r`n`r`n"
      $hb = [System.Text.Encoding]::ASCII.GetBytes($head)
      $stream.Write($hb, 0, $hb.Length)
      $stream.Write($bytes, 0, $bytes.Length)
    }
  } catch {
  } finally {
    $stream.Close()
    $client.Close()
  }
}
