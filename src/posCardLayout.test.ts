import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { KgCardQty } from './components/KgCardQty';
import { SalesQtyStepper } from './components/SalesQtyStepper';

test('POS quantity controls stay constrained by their parent width', () => {
  const kgMarkup = renderToStaticMarkup(
    React.createElement(KgCardQty, {
      unit: 'kg',
      stock: 18.5,
      selected: 1.25,
      onChange: () => undefined,
      size: 'pos',
      compact: true,
      enforceMaxLive: true,
    }),
  );

  assert.match(kgMarkup, /class="[^"]*w-full[^"]*min-w-0[^"]*max-w-full/);
  assert.match(kgMarkup, /class="[^"]*flex-wrap[^"]*min-w-0[^"]*max-w-full/);
  assert.match(kgMarkup, /موجودی:/);
  assert.match(kgMarkup, /کیلوگرم|کیلو/);
});

test('count quantity controls retain their unit label without forcing parent overflow', () => {
  const countMarkup = renderToStaticMarkup(
    React.createElement(SalesQtyStepper, {
      unit: 'عدد',
      quantity: 12,
      onChange: () => undefined,
      size: 'edit',
      showCountUnitLabel: true,
    }),
  );

  assert.match(countMarkup, /class="[^"]*flex-wrap[^"]*min-w-0[^"]*max-w-full/);
  assert.match(countMarkup, /تعداد/);
});

test('weighted POS catalog cards use a constrained grid-item layout', () => {
  const source = readFileSync(new URL('./components/AdminDashboard.tsx', import.meta.url), 'utf8');
  assert.match(source, /min-h-0 min-w-0 max-w-full overflow-hidden gap-2/);
  assert.match(source, /w-full min-w-0 max-w-full overflow-hidden text-right bg-white p-2.5/);
  assert.match(source, /w-full min-w-0 max-w-full overflow-hidden text-right bg-white hover:bg-slate-50/);
  assert.match(source, /min-w-0 max-w-full bg-slate-50 p-2.5/);
});
