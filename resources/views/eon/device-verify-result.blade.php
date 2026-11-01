<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Authorization Status · Vertex Cloud & EON Studio</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            background-color: #0b0d13;
            color: #f1f5f9;
            font-family: 'Geist', system-ui, -apple-system, sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1.5rem;
        }
        .container {
            width: 100%;
            max-width: 480px;
            background: #12151e;
            border: 1px solid #1e2433;
            border-radius: 1rem;
            padding: 2.5rem 2rem;
            text-align: center;
            box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.7);
        }
        .icon {
            width: 56px;
            height: 56px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 1.75rem;
            margin-bottom: 1.25rem;
        }
        .icon.approved {
            background: rgba(34, 197, 94, 0.15);
            color: #4ade80;
            border: 1px solid rgba(34, 197, 94, 0.3);
        }
        .icon.denied {
            background: rgba(239, 68, 68, 0.15);
            color: #f87171;
            border: 1px solid rgba(239, 68, 68, 0.3);
        }
        h1 {
            font-size: 1.35rem;
            font-weight: 600;
            color: #ffffff;
            margin-bottom: 0.75rem;
        }
        p {
            color: #94a3b8;
            font-size: 0.875rem;
            line-height: 1.6;
            margin-bottom: 2rem;
        }
        .btn-return {
            display: inline-block;
            background: #1e2433;
            color: #e2e8f0;
            text-decoration: none;
            padding: 0.75rem 1.5rem;
            border-radius: 0.625rem;
            font-size: 0.875rem;
            font-weight: 600;
            border: 1px solid #2d3748;
            transition: all 0.15s ease;
        }
        .btn-return:hover {
            background: #283144;
            color: #ffffff;
        }
    </style>
</head>
<body>
    <div class="container">
        @if ($status === 'approved')
            <div class="icon approved">✓</div>
            <h1>Device Authorized</h1>
            <p>{{ $message }}</p>
            @if (! empty($unverifiedWarning))
                <div style="background: rgba(234, 179, 8, 0.12); border: 1px solid rgba(234, 179, 8, 0.35); border-radius: 0.75rem; padding: 0.875rem 1rem; margin-bottom: 1.5rem; font-size: 0.8125rem; color: #facc15; text-align: left; line-height: 1.5;">
                    ⚠️ <strong>Welcome Credits Notice:</strong> {{ $unverifiedWarning }}
                </div>
            @endif
        @else
            <div class="icon denied">✕</div>
            <h1>Access Declined</h1>
            <p>{{ $message }}</p>
        @endif

        <a href="/" class="btn-return">Return to Dashboard</a>
    </div>
</body>
</html>
