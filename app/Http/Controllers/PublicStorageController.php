<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PublicStorageController extends Controller
{
    public function show(string $path): BinaryFileResponse
    {
        $normalized = str_replace('\\', '/', $path);
        abort_if(
            $normalized === ''
            || str_contains($normalized, '..')
            || str_starts_with($normalized, '/'),
            404,
        );
        abort_unless(Storage::disk('public')->exists($normalized), 404);

        $absolute = Storage::disk('public')->path($normalized);
        $mime = Storage::disk('public')->mimeType($normalized) ?: 'application/octet-stream';

        return response()->file($absolute, [
            'Content-Type' => $mime,
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }
}
