<?php

use App\Http\Controllers\PublicStorageController;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

Route::get('/sanctum/csrf-cookie', fn () => response()->noContent());

Route::get('/release.json', function () {
    $path = public_path('release.json');

    abort_unless(File::exists($path), 404);

    return response()->file($path, ['Content-Type' => 'application/json']);
});

Route::get('/storage/{path}', [PublicStorageController::class, 'show'])
    ->where('path', '.*');

Route::get('/{any?}', function () {
    $spaPath = public_path('index.html');

    abort_unless(File::exists($spaPath), 404);

    // The SPA shell must never come from a browser cache. `response()->file()`
    // marks it `Cache-Control: public`, so a profile that visited before a deploy
    // kept running the previous bundle (whose fingerprinted chunks still sat in
    // its cache) while a private window, which uses a separate cache, was fine.
    // Every navigation has to read the current shell so it points at the assets
    // that actually exist on the server.
    return response(File::get($spaPath), 200, [
        'Content-Type' => 'text/html; charset=UTF-8',
        'Cache-Control' => 'no-store, no-cache, must-revalidate',
        'Pragma' => 'no-cache',
    ]);
})->where('any', '^(?!api(?:/|$)|sanctum(?:/|$)|storage(?:/|$)|up$|release\.json$).*$');
