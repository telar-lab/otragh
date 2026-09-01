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

    return response()->file($spaPath);
})->where('any', '^(?!api(?:/|$)|sanctum(?:/|$)|storage(?:/|$)|up$|release\.json$).*$');
