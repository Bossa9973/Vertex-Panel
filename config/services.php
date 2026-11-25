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

];

