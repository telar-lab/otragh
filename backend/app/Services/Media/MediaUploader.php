<?php

namespace App\Services\Media;

use App\Models\Media;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class MediaUploader
{
    public function store(UploadedFile $file, ?User $actor = null, ?string $altText = null): Media
    {
        $extension = strtolower($file->guessExtension() ?: $file->getClientOriginalExtension() ?: 'bin');
        $filename = Str::uuid()->toString().'.'.$extension;
        $path = 'menu/'.$filename;
        $disk = 'public';

        Storage::disk($disk)->putFileAs('menu', $file, $filename);

        $dimensions = @getimagesize($file->getRealPath()) ?: [null, null];

        return Media::query()->create([
            'disk' => $disk,
            'path' => $path,
            'original_filename' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'size_bytes' => $file->getSize() ?: 0,
            'width' => $dimensions[0],
            'height' => $dimensions[1],
            'alt_text' => $altText,
            'checksum' => hash_file('sha256', $file->getRealPath() ?: ''),
            'uploaded_by_user_id' => $actor?->id,
        ]);
    }

    public function delete(Media $media): void
    {
        Storage::disk($media->disk)->delete($media->path);
        $media->delete();
    }
}
