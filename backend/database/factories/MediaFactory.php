<?php

namespace Database\Factories;

use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Media> */
class MediaFactory extends Factory
{
    protected $model = Media::class;

    public function definition(): array
    {
        $filename = Str::uuid()->toString().'.jpg';

        return [
            'disk' => 'public',
            'path' => 'menu/'.$filename,
            'original_filename' => 'photo.jpg',
            'mime_type' => 'image/jpeg',
            'size_bytes' => 12_345,
            'width' => 800,
            'height' => 600,
            'alt_text' => null,
            'checksum' => hash('sha256', $filename),
            'uploaded_by_user_id' => null,
        ];
    }
}
