<?php

namespace App\Http\Requests\Admin;

use App\Models\Media;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\File;

class StoreMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Media::class) ?? false;
    }

    public function rules(): array
    {
        return [
            // Laravel 13 File::image() allows jpg/jpeg/png/bmp/gif/webp (no SVG by default).
            // https://laravel.com/docs/13.x/validation#validating-files
            'file' => [
                'required',
                File::types(['jpg', 'jpeg', 'png', 'webp'])->max(2 * 1024),
            ],
            'alt_text' => ['nullable', 'string', 'max:255'],
        ];
    }
}
