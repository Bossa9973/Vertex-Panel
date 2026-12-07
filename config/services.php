<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'mailgun' => [
        'domain' => env('MAILGUN_DOMAIN'),
        'secret' => env('MAILGUN_SECRET'),
        'endpoint' => env('MAILGUN_ENDPOINT', 'api.mailgun.net'),
        'scheme' => 'https',
    ],

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI', env('APP_URL', 'http://localhost') . '/auth/social/google/callback'),
    ],

    'discord' => [
        'client_id' => env('DISCORD_CLIENT_ID'),
        'client_secret' => env('DISCORD_CLIENT_SECRET'),
        'redirect' => env('DISCORD_REDIRECT_URI', env('APP_URL', 'http://localhost') . '/auth/social/discord/callback'),
    ],



    'nowpayments' => [
        'api_key'    => env('NOWPAYMENTS_API_KEY', ''),
        'ipn_secret' => env('NOWPAYMENTS_IPN_SECRET', ''),
        'mode'       => env('NOWPAYMENTS_MODE', 'SANDBOX'),
    ],

    'sish' => [
        'domain'            => env('SISH_RELAY_HOST', 'ssh.vertexnodes.top'),
        'admin_console_url' => env('SISH_ADMIN_CONSOLE_URL'),
        'admin_token'       => env('SISH_ADMIN_TOKEN'),
        'pubkeys_path'      => env('SISH_PUBKEYS_PATH', '/root/sish/pubkeys'),
    ],

    'shrinkme' => [
        'api_key'     => env('SHRINKME_API_KEY', ''),
        'base_url'    => env('SHRINKME_API_URL', 'https://shrinkme.io/api'),
        'min_seconds' => (int) env('SHRINKME_MIN_SECONDS', 20),
    ],

    'apinex' => [
        'key' => env('APINEX_API_KEY', ''),
        'url' => env('APINEX_BASE_URL', 'https://api.apinex.bond/v1'),
    ],

    'turnstile' => [
        'enabled'    => env('TURNSTILE_ENABLED', true),
        'site_key'   => env('TURNSTILE_SITE_KEY', '1x00000000000000000000AA'),
        'secret_key' => env('TURNSTILE_SECRET_KEY', '1x0000000000000000000000000000000AA'),
    ],

    'cloudflare_ptero' => [
        'api_token'   => env('CLOUDFLARE_PTERO_API_TOKEN', ''),
        'account_id'  => env('CLOUDFLARE_PTERO_ACCOUNT_ID', ''),
        'zone_id'     => env('CLOUDFLARE_PTERO_ZONE_ID', ''),
        'base_domain' => env('CLOUDFLARE_PTERO_DOMAIN', ''),
    ],

    'vertex_website' => [
        'url'     => env('WEBSITE_API_URL', ''),
        'api_key' => env('WEBSITE_API_KEY', ''),
        'timeout' => (int) env('WEBSITE_API_TIMEOUT', 8),
    ],

    'cloudflare_sites' => [
        'api_token'              => env('CLOUDFLARE_SITES_API_TOKEN', env('CLOUDFLARE_PTERO_API_TOKEN', '')),
        'account_id'             => env('CLOUDFLARE_SITES_ACCOUNT_ID', env('CLOUDFLARE_PTERO_ACCOUNT_ID', '')),
        'zone_id'                => env('CLOUDFLARE_SITES_ZONE_ID', env('CLOUDFLARE_PTERO_ZONE_ID', '')),
        'kv_namespace_id'        => env('CLOUDFLARE_SITES_KV_NAMESPACE_ID', ''),
        'base_domain'            => env('CLOUDFLARE_SITES_BASE_DOMAIN', 'vertexnodes.top'),
        'cname_target'           => env('CLOUDFLARE_SITES_CNAME_TARGET', 'cname.vertexnodes.top'),
        'submit_webhook_secret'  => env('SITE_SUBMIT_WEBHOOK_SECRET', ''),
    ],

    'imagekit' => [
        'public_key'   => env('IMAGEKIT_PUBLIC_KEY', ''),
        'private_key'  => env('IMAGEKIT_PRIVATE_KEY', ''),
        'url_endpoint' => env('IMAGEKIT_URL_ENDPOINT', ''),
    ],

    'b2_media' => [
        'key_id'          => env('B2_KEY_ID', ''),
        'application_key' => env('B2_APPLICATION_KEY', ''),
        'bucket'          => env('B2_BUCKET', ''),
        'region'          => env('B2_REGION', 'us-west-004'),
        'endpoint'        => env('B2_ENDPOINT', 'https://s3.us-west-004.backblazeb2.com'),
        'public_cdn_url'  => env('B2_PUBLIC_CDN_URL', ''),
    ],

];

