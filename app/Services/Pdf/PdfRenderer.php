<?php

namespace App\Services\Pdf;

use Dompdf\Dompdf;
use Dompdf\Options;

final class PdfRenderer
{
    public function renderHtml(string $html, string $paper = 'A4'): string
    {
        $options = new Options;
        $options->set('isRemoteEnabled', false);
        $options->set('defaultFont', 'DejaVu Sans');

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html, 'UTF-8');
        $dompdf->setPaper($paper);
        $dompdf->render();

        return $dompdf->output() ?? '';
    }
}
