<?php

namespace Convoy\Services\Sites;

use Illuminate\Support\Str;
use RuntimeException;

class ImageKitService
{
    private const UPLOAD_ENDPOINT = 'https://upload.imagekit.io/api/v1/files/upload';

    private const ALLOWED_MIME_EXT = [
        'image/png'  => 'png',
        'image/jpeg' => 'jpg',
        'image/webp' => 'webp',
        'image/gif'  => 'gif',
    ];

    public function isConfigured(): bool
    {
        return $this->publicKey() !== ''
            && $this->privateKey() !== ''
            && $this->urlEndpoint() !== '';
    }

    private function publicKey(): string
    {
        return trim((string) config('services.imagekit.public_key', ''));
    }

    private function privateKey(): string
    {
        return trim((string) config('services.imagekit.private_key', ''));
    }

    private function urlEndpoint(): string
    {
        return rtrim(trim((string) config('services.imagekit.url_endpoint', '')), '/');
    }

    /**
     * Generate signed client-side upload parameters for ImageKit.io
     * so browsers upload images directly without hitting VPS bandwidth or disk.
     *
     * @return array{
     *   provider: string,
     *   upload_url: string,
     *   public_key: string,
     *   token: string,
     *   expire: int,
     *   signature: string,
     *   folder: string,
     *   file_name: string,
     *   content_type: string
     * }
     */
    public function createSignedImageUpload(string $siteUuid, string $contentType, int $expiresIn = 300): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('ImageKit.io media storage is not configured.');
        }

        $mime = strtolower(trim($contentType));
        if (!isset(self::ALLOWED_MIME_EXT[$mime])) {
            throw new RuntimeException('Unsupported image format. Allowed: PNG, JPG, WebP, GIF.');
        }

        $ext = self::ALLOWED_MIME_EXT[$mime];
        $safeUuid = preg_replace('/[^a-zA-Z0-9_-]/', '', $siteUuid) ?: 'site';
        $folder = '/sites/' . $safeUuid;
        $fileName = time() . '-' . Str::random(10) . '.' . $ext;

        $token = (string) Str::uuid();
        $expire = time() + max(60, min(3500, $expiresIn));
        $signature = hash_hmac('sha1', $token . $expire, $this->privateKey());

        return [
            'provider'     => 'imagekit',
            'upload_url'   => self::UPLOAD_ENDPOINT,
            'public_key'   => $this->publicKey(),
            'token'        => $token,
            'expire'       => $expire,
            'signature'    => $signature,
            'folder'       => $folder,
            'file_name'    => $fileName,
            'content_type' => $mime,
        ];
    }
}
