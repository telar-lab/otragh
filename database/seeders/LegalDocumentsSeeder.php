<?php

namespace Database\Seeders;

use App\Enums\LegalDocumentStatus;
use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;

class LegalDocumentsSeeder extends Seeder
{
    public function run(): void
    {
        $path = dirname(base_path()).'/docs/legal/DRAFT_POLICIES_FA.md';
        $full = File::exists($path) ? File::get($path) : 'پیش‌نویس سیاست اتراق';

        $documents = [
            LegalDocumentType::OnlineOrderTerms->value => [
                'title' => 'شرایط سفارش آنلاین اتراق',
                'body' => $this->extract($full, ['## ۲.', '## ۳.', '## ۴.', '## ۵.', '## ۱۳.']),
            ],
            LegalDocumentType::Privacy->value => [
                'title' => 'حریم خصوصی اتراق',
                'body' => $this->extract($full, ['## ۱.', '## ۶.', '## ۷.', '## ۸.', '## ۹.', '## ۱۱.', '## ۱۲.']),
            ],
            LegalDocumentType::AccountAnonymization->value => [
                'title' => 'ناشناس‌سازی و حذف حساب',
                'body' => $this->extract($full, ['## ۱۰.']),
            ],
            LegalDocumentType::MarketingConsent->value => [
                'title' => 'رضایت پیامک بازاریابی',
                'body' => "ارسال پیامک تبلیغاتی نیازمند رضایت جداگانه و اختیاری است.\n\n"
                    .$this->extract($full, ['## ۷.', '## ۱۳.']),
            ],
        ];

        foreach ($documents as $type => $payload) {
            $body = trim($payload['body']) !== '' ? $payload['body'] : $full;
            LegalDocument::query()->updateOrCreate(
                ['type' => $type, 'version' => 1],
                [
                    'title' => $payload['title'],
                    'body' => $body,
                    'status' => LegalDocumentStatus::Published,
                    'content_hash' => hash('sha256', $body),
                    'effective_at' => now('UTC'),
                    'published_at' => now('UTC'),
                    'edit_version' => 1,
                ],
            );
        }
    }

    /**
     * @param  list<string>  $headings
     */
    private function extract(string $full, array $headings): string
    {
        $chunks = [];
        foreach ($headings as $heading) {
            if (preg_match('/'.preg_quote($heading, '/').'.*?(?=\n## |\z)/s', $full, $match)) {
                $chunks[] = trim($match[0]);
            }
        }

        return implode("\n\n", $chunks);
    }
}
