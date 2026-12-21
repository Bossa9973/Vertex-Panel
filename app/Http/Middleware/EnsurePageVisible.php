<?php

namespace Convoy\Http\Middleware;

use Closure;
use Convoy\Support\PageVisibility;
use Illuminate\Http\Request;

class EnsurePageVisible
{
    /**
     * Block non-admin requests with HTTP 404 when all given page keys are hidden.
     */
    public function handle(Request $request, Closure $next, string ...$pageKeys)
    {
        if ($request->user()?->root_admin) {
            return $next($request);
        }

        if (PageVisibility::areAllHidden($pageKeys)) {
            return response()->json([
                'message' => 'Not Found',
            ], 404);
        }

        return $next($request);
    }
}
