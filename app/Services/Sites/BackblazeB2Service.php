<?php

namespace Convoy\Services\Sites;

use Illuminate\Support\Str;
use RuntimeException;

class BackblazeB2Service
{
    private const ALLOWED_MIME_EXT = [
        'image/png'  => 'png',
        'image/jpeg' => 'jpg',
        'image/webp' => 'webp',
        'image/gif'  => 'gif',
    ];

    public function isConfigured(): bool
    {
        return !empty($this->keyId())
            && !empty($this->applicationKey())
            && !empty($this->bucket())
            && !empty($this->endpoint());
    }

    private function keyId(): string
    {
        return trim((string) config('services.b2_media.key_id', ''));
    }

    private function applicationKey(): string
    {
        return trim((string) config('services.b2_media.application_key', ''));
    }

    private function bucket(): string
    {
        return trim((string) config('services.b2_media.bucket', ''));
    }

    private function region(): string
    {
        return trim((string) config('services.b2_media.region', 'us-west-004'));
    }

    private function endpoint(): string
    {
        return rtrim(trim((string) config('services.b2_media.endpoint', '')), '/');
    }

    private function publicCdnBase(): string
    {
        $cdn = rtrim(trim((string) config('services.b2_media.public_cdn_url', '')), '/');
        if ($cdn !== '') {
            return $cdn;
        }
        return $this->endpoint() . '/' . $this->bucket();
    }

    /**
     * Generate an AWS SigV4 presigned PUT URL for Backblaze B2 S3-compatible endpoint
     * so browsers upload images directly without hitting VPS bandwidth or disk.
     *
     * @return array{upload_url: string, public_url: string, object_key: string, content_type: string, expires_in: int}
     */
    public function createPresignedImageUpload(string $siteUuid, string $contentType, int $expiresIn = 300): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('Backblaze B2 media storage is not configured.');
        }

        $mime = strtolower(trim($contentType));
        if (!isset(self::ALLOWED_MIME_EXT[$mime])) {
            throw new RuntimeException('Unsupported image format. Allowed: PNG, JPG, WebP, GIF.');
        }

        $ext = self::ALLOWED_MIME_EXT[$mime];
        $objectKey = 'sites/' . preg_replace('/[^a-zA-Z0-9_-]/', '', $siteUuid) . '/' . time() . '-' . Str::random(10) . '.' . $ext;

        $endpointParts = parse_url($this->endpoint());
        $host = (string) ($endpointParts['host'] ?? '');
        $scheme = (string) ($endpointParts['scheme'] ?? 'https');
        if ($host === '') {
            throw new RuntimeException('Invalid B2_ENDPOINT configuration.');
        }

        $bucket = $this->bucket();
        $region = $this->region();
        $service = 's3';

        $now = gmdate('Ymd\THis\Z');
        $dateStamp = gmdate('Ymd');
        $credentialScope = "{$dateStamp}/{$region}/{$service}/aws4_request";
        $canonicalUri = '/' . rawurlencode($bucket) . '/' . implode('/', array_map('rawurlencode', explode('/', $objectKey)));

        $queryParams = [
            'X-Amz-Algorithm'     => 'AWS4-HMAC-SHA256',
            'X-Amz-Credential'    => $this->keyId() . '/' . $credentialScope,
            'X-Amz-Date'          => $now,
            'X-Amz-Expires'       => (string) $expiresIn,
            'X-Amz-SignedHeaders' => 'content-type;host',
        ];
        ksort($queryParams);
        $canonicalQueryString = http_build_query($queryParams, '', '&', PHP_QUERY_RFC3986);

        $canonicalHeaders = "content-type:{$mime}\nhost:{$host}\n";
        $signedHeaders = 'content-type;host';
        $canonicalRequest = "PUT\n{$canonicalUri}\n{$canonicalQueryString}\n{$canonicalHeaders}\n{$signedHeaders}\nUNSIGNED-PAYLOAD";

        $stringToSign = "AWS4-HMAC-SHA256\n{$now}\n{$credentialScope}\n" . hash('sha256', $canonicalRequest);

        $kDate = hash_hmac('sha256', $dateStamp, 'AWS4' . $this->applicationKey(), true);
        $kRegion = hash_hmac('sha256', $region, $kDate, true);
        $kService = hash_hmac('sha256', $service, $kRegion, true);
        $kSigning = hash_hmac('sha256', 'aws4_request', $kService, true);
        $signature = hash_hmac('sha256', $stringToSign, $kSigning);

        $uploadUrl = "{$scheme}://{$host}{$canonicalUri}?{$canonicalQueryString}&X-Amz-Signature={$signature}";
        $publicUrl = $this->publicCdnBase() . '/' . $objectKey;

        return [
            'upload_url'   => $uploadUrl,
            'public_url'   => $publicUrl,
            'object_key'   => $objectKey,
            'content_type' => $mime,
            'expires_in'   => $expiresIn,
        ];
    }
}
