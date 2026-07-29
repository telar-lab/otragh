<?php

namespace App\Http\Resources;

use App\Models\OtpChallenge;
use App\Support\PhoneNormalizer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin OtpChallenge */
class OtpChallengeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'accepted' => true,
            'challenge_id' => $this->id,
            'expires_at' => $this->expires_at->toIso8601String(),
            'resend_at' => $this->resend_available_at->toIso8601String(),
            'destination' => PhoneNormalizer::mask($this->normalized_phone),
        ];
    }
}
