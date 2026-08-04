<?php

namespace App\Jobs;

use App\Models\ReportExport;
use App\Services\Report\ReportService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Throwable;

final class ProcessReportExportJob implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public function __construct(public readonly int $exportId) {}

    public function handle(ReportService $reports): void
    {
        $export = ReportExport::query()->find($this->exportId);
        if ($export === null || $export->status !== 'queued') {
            return;
        }

        $export->forceFill(['status' => 'processing'])->save();

        try {
            $filters = array_merge($export->filters ?? [], []);
            $payload = match ($export->report_type) {
                'sales' => $reports->sales($filters),
                'items' => $reports->items($filters),
                default => $reports->customers($filters),
            };

            $csv = $this->toCsv($export->report_type, $payload);
            $path = 'exports/report-'.$export->id.'.'.$export->format;
            Storage::disk('local')->put($path, $csv);

            $export->forceFill([
                'status' => 'completed',
                'disk_path' => $path,
                'completed_at' => now('UTC'),
            ])->save();
        } catch (Throwable $e) {
            $export->forceFill([
                'status' => 'failed',
                'error_message' => substr($e->getMessage(), 0, 500),
            ])->save();
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function toCsv(string $type, array $payload): string
    {
        $lines = [];
        if ($type === 'sales') {
            $lines[] = 'bucket,orders_count,total_amount';
            foreach ($payload['series'] ?? [] as $row) {
                $lines[] = implode(',', [(string) $row['bucket'], $row['orders_count'], $row['total_amount']]);
            }
        } elseif ($type === 'items') {
            $lines[] = 'name,quantity,revenue';
            foreach ($payload['items'] ?? [] as $row) {
                $lines[] = '"'.str_replace('"', '""', (string) $row['name']).'",'.$row['quantity'].','.$row['revenue'];
            }
        } else {
            $lines[] = 'metric,value';
            foreach ($payload as $key => $value) {
                if (! is_scalar($value)) {
                    continue;
                }
                $lines[] = $key.','.$value;
            }
        }

        return implode("\n", $lines)."\n";
    }
}
