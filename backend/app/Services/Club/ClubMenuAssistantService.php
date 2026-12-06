<?php

namespace App\Services\Club;

use App\Models\ClubSetting;
use App\Models\MenuItem;
use App\Models\OrderItem;
use Illuminate\Support\Collection;

final class ClubMenuAssistantService
{
    private const VEGETARIAN_HINTS = ['گیاه', 'سبزی', 'سالاد', 'پنیر', 'قارچ', 'بادمجان', 'کدو', 'لوبیا', 'عدس', 'سیب‌زمینی', 'سیب زمینی'];

    /**
     * Rule-based menu assistant. Returns real, orderable items with a Persian reply.
     *
     * @param  array{budget?:int|null,preference?:string|null,query?:string|null}  $input
     * @return array{message:string,items:list<array<string,mixed>>,mode:string}
     */
    public function suggest(array $input): array
    {
        $settings = ClubSetting::current();
        $budget = isset($input['budget']) ? (int) $input['budget'] : null;
        $preference = (string) ($input['preference'] ?? 'popular');
        $query = trim((string) ($input['query'] ?? ''));

        $items = MenuItem::query()
            ->available()
            ->with(['category:id,name', 'todayInventory'])
            ->get()
            ->filter(fn (MenuItem $item): bool => $item->isSellableToday());

        if ($query !== '') {
            $needle = mb_strtolower($query);
            $items = $items->filter(function (MenuItem $item) use ($needle): bool {
                $haystack = mb_strtolower($item->name.' '.($item->description ?? '').' '.($item->category->name ?? ''));

                return str_contains($haystack, $needle);
            });
        }

        if ($preference === 'vegetarian') {
            $items = $items->filter(function (MenuItem $item): bool {
                $haystack = mb_strtolower($item->name.' '.($item->description ?? ''));
                foreach (self::VEGETARIAN_HINTS as $hint) {
                    if (str_contains($haystack, $hint)) {
                        return true;
                    }
                }

                return false;
            });
        }

        if ($budget !== null && $budget > 0) {
            $items = $items->filter(fn (MenuItem $item): bool => $item->price <= $budget);
        }

        $popularity = $this->popularityMap();

        $items = match ($preference) {
            'cheap' => $items->sortBy('price'),
            'chef' => $items->sortByDesc(fn (MenuItem $item): int => ($item->is_featured ? 1 : 0) * 1000 + ($popularity[$item->id] ?? 0)),
            default => $items->sortByDesc(fn (MenuItem $item): int => $popularity[$item->id] ?? 0),
        };

        /** @var Collection<int, MenuItem> $picked */
        $picked = $items->take(4)->values();

        $message = match (true) {
            $picked->isEmpty() && $budget !== null => 'با این بودجه آیتم موجودی پیدا نکردم. بودجه را کمی بالا ببر یا سلیقه را عوض کن.',
            $picked->isEmpty() && $preference === 'vegetarian' => 'الان گزینهٔ گیاهی موجودی نداریم؛ می‌توانی از بین پیشنهادهای سرآشپز انتخاب کنی.',
            $picked->isEmpty() => 'الان آیتم مناسبی پیدا نکردم. کمی بعد دوباره امتحان کن.',
            $preference === 'cheap' => 'این‌ها خوش‌قیمت‌ترین گزینه‌های موجود امروز هستند:',
            $preference === 'chef' => 'پیشنهاد سرآشپز برای امروز:',
            $preference === 'vegetarian' => 'گزینه‌های گیاهی و سبک امروز:',
            $query !== '' => 'این‌ها به جست‌وجوی تو نزدیک‌اند:',
            default => 'محبوب‌ترین انتخاب‌های مشتری‌ها امروز:',
        };

        if ($budget !== null && $picked->isNotEmpty()) {
            $message .= ' (بودجه: '.number_format($budget).' تومان)';
        }

        return [
            'message' => $message,
            'mode' => $settings->menu_assistant_mode === 'llm' ? 'rules_fallback' : 'rules',
            'items' => $picked->map(fn (MenuItem $item): array => [
                'id' => $item->id,
                'name' => $item->name,
                'description' => $item->description,
                'price' => $item->price,
                'category' => $item->category->name ?? null,
                'is_featured' => $item->is_featured,
                'available_quantity' => $item->availableQuantityToday(),
            ])->all(),
        ];
    }

    /**
     * @return Collection<int, int>
     */
    private function popularityMap(): Collection
    {
        /** @var Collection<int, int> $map */
        $map = OrderItem::query()
            ->where('created_at', '>=', now('UTC')->subDays(30))
            ->whereNotNull('menu_item_id')
            ->selectRaw('menu_item_id, SUM(quantity) as sold')
            ->groupBy('menu_item_id')
            ->pluck('sold', 'menu_item_id')
            ->map(fn ($sold): int => (int) $sold);

        return $map;
    }
}
