import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MotorcycleIcon } from './components/MotorcycleIcon';

describe('MotorcycleIcon', () => {
  it('renders a decorative motorcycle SVG with two wheels', () => {
    const markup = renderToStaticMarkup(React.createElement(MotorcycleIcon, { className: 'h-4 w-4' }));

    assert.match(markup, /<svg/);
    assert.match(markup, /aria-hidden="true"/);
    assert.match(markup, /viewBox="0 0 24 24"/);
    assert.equal((markup.match(/<circle/g) ?? []).length, 2);
    assert.match(markup, /<path/);
    assert.match(markup, /class="h-4 w-4"/);
  });
});
