<?php

namespace Convoy\Http\Controllers\Auth;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class EmailVerificationController extends Controller
{
    /**
     * Handle incoming email verification link.
     */
    public function verify(Request $request, $id, $hash): RedirectResponse
    {
        /** @var User|null $user */
        $user = User::find($id);

        if (!$user) {
            return redirect('/?error=' . urlencode('Verification failed: User account not found.'));
        }

        if (!hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
            return redirect('/?error=' . urlencode('Verification failed: Invalid or tampered email verification signature.'));
        }

        if (!$request->hasValidSignature()) {
            return redirect('/?error=' . urlencode('Verification failed: This email verification link has expired or is invalid.'));
        }

        $wasAlreadyVerified = $user->hasVerifiedEmail();

        if (!$wasAlreadyVerified) {
            $user->markEmailAsVerified();
            event(new Verified($user));
        }

        // Atomically award the 10.00 BOLTs welcome bonus if not already awarded
        $bonusAwarded = false;
        try {
            $bonusAwarded = DB::transaction(function () use ($user) {
                /** @var User $freshUser */
                $freshUser = User::where('id', $user->id)->lockForUpdate()->first();

                $alreadyReceivedBonus = $freshUser->creditTransactions()
                    ->where('type', 'bonus')
                    ->where(function ($q) {
                        $q->where('description', 'like', '%Welcome Bonus%')
                          ->orWhere('description', 'like', '%Sign-Up Bonus%');
                    })
                    ->exists();

                if (!$alreadyReceivedBonus) {
                    $freshUser->increment('credits', 10.00);
                    $freshUser->creditTransactions()->create([
                        'amount'       => 10.00,
                        'type'         => 'bonus',
                        'description'  => 'Welcome Bonus Credits (Email Verified)',
                        'reference_id' => 'BONUS-' . Str::upper(Str::random(8)),
                    ]);

                    \Convoy\Facades\Activity::event('user:email-verified-bonus')
                        ->actor($freshUser)
                        ->property(['email' => $freshUser->email, 'amount' => 10.00])
                        ->log("Awarded 10.00 BOLTs welcome bonus to {$freshUser->email} upon email verification");

                    return true;
                }

                return false;
            });
        } catch (\Throwable $e) {
            Log::error('Error awarding welcome bonus upon verification: ' . $e->getMessage());
        }

        // Automatically log in the user if not currently authenticated as this user
        if (!Auth::check() || Auth::id() !== $user->id) {
            Auth::login($user);
            $request->session()->regenerate();
        }

        $message = $bonusAwarded
            ? 'Email successfully verified! 10.00 BOLTs welcome bonus has been added to your balance.'
            : 'Email successfully verified!';

        return redirect('/?verified=1&success=' . urlencode($message));
    }

    /**
     * Resend verification email to authenticated user.
     */
    public function resend(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'success' => true,
                'message' => 'Your email address is already verified.',
                'already_verified' => true,
            ]);
        }

        $throttleKey = 'verify-resend|' . $user->id;
        if (RateLimiter::tooManyAttempts($throttleKey, 3)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return response()->json([
                'message' => "Too many verification requests. Please wait {$seconds} seconds before trying again.",
            ], 429);
        }
        RateLimiter::hit($throttleKey, 1800); // 3 attempts per 30 minutes

        try {
            $user->sendEmailVerificationNotification();
        } catch (\Throwable $e) {
            Log::error("Failed sending verification email to {$user->email}: " . $e->getMessage());
            return response()->json([
                'message' => 'Failed to send verification email. Please check that mail services are operational.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => "Verification link has been sent to {$user->email}. Please check your inbox and spam folder.",
        ]);
    }
}
