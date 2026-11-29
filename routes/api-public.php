<?php

use Convoy\Http\Controllers\Public\CatalogController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Catalog API Routes
|--------------------------------------------------------------------------
| Unauthenticated, read-only, rate-limited endpoints consumed by the
| public marketing website. All responses are cached and strictly exclude
| sensitive infrastructure metadata.
*/

Route::get('/catalog', [CatalogController::class, 'index'])->name('catalog');
