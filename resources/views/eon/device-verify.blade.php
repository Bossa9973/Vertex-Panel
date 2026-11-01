<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Authorize Device · Vertex Cloud & EON Studio</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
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
            padding: 2.25rem;
            box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.7);
        }
        .header {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            margin-bottom: 1.5rem;
        }
        .badge {
            display: inline-flex;
            align-items: center;
            gap: 0.35rem;
            background: rgba(56, 189, 248, 0.12);
            color: #38bdf8;
            font-size: 0.75rem;
            font-weight: 600;
            padding: 0.25rem 0.6rem;
            border-radius: 9999px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        h1 {
            font-size: 1.35rem;
            font-weight: 600;
            color: #ffffff;
            margin-bottom: 0.5rem;
        }
        p.subtitle {
            color: #94a3b8;
            font-size: 0.875rem;
            line-height: 1.5;
            margin-bottom: 1.75rem;
        }
        .device-info-box {
            background: #181d2a;
            border: 1px solid #252d40;
            border-radius: 0.75rem;
            padding: 1rem 1.25rem;
            margin-bottom: 1.75rem;
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }
        .info-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.8125rem;
        }
        .info-label { color: #64748b; }
        .info-value { color: #e2e8f0; font-weight: 500; }
        .info-value.email { color: #38bdf8; }
        .code-input-group {
            margin-bottom: 1.75rem;
        }
        label.code-label {
            display: block;
            font-size: 0.8125rem;
            font-weight: 500;
            color: #cbd5e1;
            margin-bottom: 0.5rem;
        }
        input.code-input {
            width: 100%;
            background: #090b10;
            border: 1.5px solid #2d3748;
            border-radius: 0.625rem;
            color: #ffffff;
            font-family: 'JetBrains Mono', monospace;
            font-size: 1.5rem;
            font-weight: 600;
            letter-spacing: 0.18em;
            text-align: center;
            padding: 0.75rem 1rem;
            text-transform: uppercase;
            outline: none;
            transition: border-color 0.15s ease;
        }
        input.code-input:focus {
            border-color: #38bdf8;
            box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.2);
        }
        .error-message {
            margin-top: 0.5rem;
            color: #f87171;
            font-size: 0.8125rem;
        }
        .actions {
            display: flex;
            gap: 0.75rem;
        }
        button {
            flex: 1;
            padding: 0.75rem 1rem;
            border-radius: 0.625rem;
            font-size: 0.875rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.15s ease;
            border: none;
        }
        .btn-approve {
            background: #38bdf8;
            color: #0b0d13;
        }
        .btn-approve:hover {
            background: #7dd3fc;
            box-shadow: 0 4px 12px rgba(56, 189, 248, 0.3);
        }
        .btn-deny {
            background: #1e2433;
            color: #94a3b8;
            border: 1px solid #2d3748;
        }
        .btn-deny:hover {
            background: #283144;
            color: #e2e8f0;
        }
        .footer-note {
            margin-top: 1.5rem;
            text-align: center;
            font-size: 0.75rem;
            color: #64748b;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <span class="badge">⚡ EON Auth</span>
        </div>
        <h1>Authorize Device</h1>
        <p class="subtitle">An application is requesting access to your Vertex Cloud account for autonomous coding sessions.</p>

        @if (! $user->hasVerifiedEmail())
            <div style="background: rgba(234, 179, 8, 0.12); border: 1px solid rgba(234, 179, 8, 0.35); border-radius: 0.75rem; padding: 0.875rem 1rem; margin-bottom: 1.5rem; font-size: 0.8125rem; color: #facc15; line-height: 1.5;">
                ⚠️ <strong>Email Unverified:</strong> Please verify your email address ({{ $user->email }}) to unlock your 10.00 BOLTs welcome credits for autonomous EON sessions.
            </div>
        @endif

        <div class="device-info-box">
            <div class="info-row">
                <span class="info-label">Application</span>
                <span class="info-value">{{ $clientName }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Account</span>
                <span class="info-value email">{{ $user->email }}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Scope</span>
                <span class="info-value">CLI & Studio Session Token</span>
            </div>
        </div>

        <form method="POST" action="/device/approve" onsubmit="var btns=this.querySelectorAll('button'); setTimeout(function(){ btns.forEach(function(b){ b.disabled=true; b.style.opacity='0.6'; }); }, 50);">
            @csrf
            <div class="code-input-group">
                <label for="user_code" class="code-label">Confirmation Code</label>
                <input 
                    type="text" 
                    id="user_code" 
                    name="user_code" 
                    class="code-input" 
                    maxlength="9" 
                    placeholder="XXXX-XXXX" 
                    value="{{ old('user_code', $userCode) }}" 
                    required 
                    autocomplete="off" 
                    autofocus
                >
                @if ($errors->has('user_code'))
                    <div class="error-message">{{ $errors->first('user_code') }}</div>
                @endif
            </div>

            <div class="actions">
                <button type="submit" name="action" value="deny" class="btn-deny">Deny</button>
                <button type="submit" name="action" value="approve" class="btn-approve">Approve</button>
            </div>
        </form>

        <p class="footer-note">Only approve if you initiated this request from your terminal or EON Studio.</p>
    </div>
</body>
</html>
