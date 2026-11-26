<?php

namespace Tests\Feature\Payments;

use Illuminate\Console\Scheduling\Schedule;
use Tests\TestCase;

class PaymentReconciliationScheduleTest extends TestCase
{
    public function test_reconciliation_is_scheduled_every_five_minutes_and_gated_by_environment_flag(): void
    {
        require_once base_path('routes/console.php');

        $event = collect(app(Schedule::class)->events())
            ->first(static fn ($event): bool => $event->description === 'otragh-payment-reconciliation');

        $this->assertNotNull($event);
        $this->assertSame('*/5 * * * *', $event->expression);

        config(['otragh.payment.reconciliation_enabled' => false]);
        $this->assertFalse($event->filtersPass(app()));

        config(['otragh.payment.reconciliation_enabled' => true]);
        $this->assertTrue($event->filtersPass(app()));
    }
}
