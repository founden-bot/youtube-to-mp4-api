<?php
// A YouTube video as an MP4 file, in PHP 8 with the curl extension:
//   php mp4.php "https://www.youtube.com/watch?v=jNQXAC9IVRw" 1080

function call(array $body): array
{
    $request = curl_init('https://suprsonic.ai/v1/video/download');
    curl_setopt_array($request, [
        CURLOPT_POSTFIELDS => json_encode($body),
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . getenv('SUPRSONIC_API_KEY'), 'Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 180,
    ]);
    $answer = json_decode((string) curl_exec($request), true);
    if (!($answer['success'] ?? false)) {
        throw new RuntimeException($answer['error']['message'] ?? (curl_error($request) ?: 'No answer'));
    }
    return $answer['data'];
}

[, $url, $quality] = $argv + [2 => '1080'];
$data = call(['url' => $url, 'quality' => $quality, 'format' => 'mp4']);
while ($data['status'] === 'processing') { // a long one: asking again is free
    sleep((int) ceil($data['retry_after_seconds']));
    $data = call(['job_id' => $data['job_id']]);
}
if (!copy($data['download_url'], $data['filename'])) {
    throw new RuntimeException('The file could not be saved');
}
echo "{$data['filename']}, {$data['duration_seconds']} s\n";
