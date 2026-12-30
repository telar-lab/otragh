<?php

namespace App\Providers;

use App\Models\Coupon;
use App\Models\Customer;
use App\Models\CustomerAddress;
use App\Models\DailyInventory;
use App\Models\LegalDocument;
use App\Models\Media;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SmsCampaign;
use App\Models\StoreSetting;
use App\Models\User;
use App\Policies\CouponPolicy;
use App\Policies\CustomerAddressPolicy;
use App\Policies\CustomerPolicy;
use App\Policies\DailyInventoryPolicy;
use App\Policies\LegalDocumentPolicy;
use App\Policies\MediaPolicy;
use App\Policies\MenuCategoryPolicy;
use App\Policies\MenuItemPolicy;
use App\Policies\OrderPolicy;
use App\Policies\PaymentPolicy;
use App\Policies\SmsCampaignPolicy;
use App\Policies\StoreSettingPolicy;
use App\Policies\UserPolicy;
use App\Support\ApiResponse;
use App\Support\LocalViteSessions;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Routing\Events\RouteMatched;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        LocalViteSessions::apply();

        // Admin SPA requests share one database-backed session and are issued
        // concurrently. Serialize only session-sensitive Admin/auth routes so
        // an in-flight response cannot overwrite a logout/session rotation.
        Event::listen(RouteMatched::class, static function (RouteMatched $event): void {
            $uri = $event->route->uri();

            $requiresSessionLock = str_starts_with($uri, 'api/v1/admin/')
                || in_array($uri, [
                    'api/v1/me',
                    'api/v1/auth/admin/login',
                    'api/v1/auth/logout',
                    'sanctum/csrf-cookie',
                ], true);

            if ($requiresSessionLock) {
                $event->route->block(30, 30);
            }
        });

        Gate::policy(User::class, UserPolicy::class);
        Gate::policy(Customer::class, CustomerPolicy::class);
        Gate::policy(CustomerAddress::class, CustomerAddressPolicy::class);
        Gate::policy(Coupon::class, CouponPolicy::class);
        Gate::policy(LegalDocument::class, LegalDocumentPolicy::class);
        Gate::policy(Order::class, OrderPolicy::class);
        Gate::policy(Payment::class, PaymentPolicy::class);
        Gate::policy(SmsCampaign::class, SmsCampaignPolicy::class);
        Gate::policy(MenuCategory::class, MenuCategoryPolicy::class);
        Gate::policy(MenuItem::class, MenuItemPolicy::class);
        Gate::policy(Media::class, MediaPolicy::class);
        Gate::policy(DailyInventory::class, DailyInventoryPolicy::class);
        Gate::policy(StoreSetting::class, StoreSettingPolicy::class);

        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(max(1, (int) config('otragh.api.rate_limit_per_minute', 120)))->by($request->ip());
        });

        RateLimiter::for('payment-link-start', function (Request $request) {
            $token = (string) $request->route('token');

            return Limit::perMinute(10)
                ->by('payment-link-start:'.hash('sha256', (string) $request->ip().'|'.$token));
        });

        RateLimiter::for('login', function (Request $request) {
            return Limit::perMinute(10)
                ->by('admin-login:ip:'.hash('sha256', (string) $request->ip()))
                ->response(function (Request $request, array $headers) {
                    return ApiResponse::error(
                        'تعداد درخواست‌های ورود از این IP بیش از حد مجاز است. لطفاً بعداً دوباره تلاش کنید.',
                        'ADMIN_LOGIN_RATE_LIMITED',
                        429,
                        headers: $headers,
                    );
                });
        });

        RateLimiter::for('otp', function (Request $request) {
            return Limit::perMinute(30)->by($request->ip());
        });
    }
}
