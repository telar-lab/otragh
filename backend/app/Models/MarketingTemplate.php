<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $title
 * @property string $message
 * @property string $mode
 * @property string|null $discount_type
 * @property int|null $discount_value
 * @property int|null $valid_days
 * @property string|null $segment
 * @property bool $is_builtin
 * @property int $sort_order
 * @property int|null $created_by_user_id
 */
class MarketingTemplate extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'message',
        'mode',
        'discount_type',
        'discount_value',
        'valid_days',
        'segment',
        'is_builtin',
        'sort_order',
        'created_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'discount_value' => 'integer',
            'valid_days' => 'integer',
            'sort_order' => 'integer',
            'is_builtin' => 'boolean',
            'created_by_user_id' => 'integer',
        ];
    }
}
