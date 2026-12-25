import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BUSINESS_TYPES,
  DEFAULT_BUSINESS_TYPE,
  OVERRIDABLE_THEME_TOKENS,
  applyThemeOverrides,
  isBusinessType,
  listBusinessPresets,
  resolveBusinessPreset,
  sanitizeThemeOverrides,
} from './businessPresets';

describe('business presets', () => {
  it('exposes a preset for every declared business type', () => {
    const presets = listBusinessPresets();
    assert.equal(presets.length, BUSINESS_TYPES.length);
    assert.deepEqual(presets.map((preset) => preset.id), [...BUSINESS_TYPES]);
    for (const preset of presets) {
      assert.ok(preset.label.length > 0);
      assert.ok(preset.terminology.item.length > 0);
      assert.ok(preset.terminology.order.length > 0);
    }
  });

  it('falls back to the restaurant preset for unknown or empty values', () => {
    assert.equal(resolveBusinessPreset(null).id, DEFAULT_BUSINESS_TYPE);
    assert.equal(resolveBusinessPreset(undefined).id, DEFAULT_BUSINESS_TYPE);
    assert.equal(resolveBusinessPreset('').id, DEFAULT_BUSINESS_TYPE);
    assert.equal(resolveBusinessPreset('pharmacy').id, DEFAULT_BUSINESS_TYPE);
  });

  it('accepts business types case-insensitively with extra spaces', () => {
    assert.equal(resolveBusinessPreset('  FastFood ').id, 'fastfood');
    assert.equal(resolveBusinessPreset('CAFE').id, 'cafe');
    assert.equal(isBusinessType('bakery'), true);
    assert.equal(isBusinessType('restaurant '), false);
    assert.equal(isBusinessType(42), false);
  });

  it('keeps the restaurant preset fully featured so current behavior never shrinks', () => {
    const restaurant = resolveBusinessPreset('restaurant');
    assert.equal(restaurant.capabilities.delivery, true);
    assert.equal(restaurant.capabilities.pickup, true);
    assert.equal(restaurant.capabilities.dineIn, true);
    assert.equal(restaurant.capabilities.preorder, true);
    assert.equal(restaurant.capabilities.modifiers, true);
    assert.equal(restaurant.capabilities.weightSales, true);
    assert.equal(restaurant.layout.categoryColors, true);
  });

  it('keeps category colors enabled for every business type (ADR-008)', () => {
    for (const preset of listBusinessPresets()) {
      assert.equal(preset.layout.categoryColors, true);
    }
  });

  it('returns frozen presets so callers cannot mutate shared defaults', () => {
    const preset = resolveBusinessPreset('cafe');
    assert.equal(Object.isFrozen(preset), true);
    assert.equal(Object.isFrozen(preset.capabilities), true);
    assert.equal(Object.isFrozen(preset.layout), true);
    assert.equal(Object.isFrozen(preset.terminology), true);
  });
});

describe('theme override sanitizer', () => {
  it('keeps only known tokens with safe color values', () => {
    const result = sanitizeThemeOverrides({
      '--brand-red': ' #D32F2F ',
      '--brand-red-dark': 'rgb(183, 28, 28)',
      '--brand-text': 'red; background:url(x)',
      '--brand-muted': 'javascript:alert(1)',
      '--unknown-token': '#000000',
      '--brand-border': 123,
    });
    assert.deepEqual(result, {
      '--brand-red': '#D32F2F',
      '--brand-red-dark': 'rgb(183, 28, 28)',
    });
  });

  it('returns an empty object for null or non-object input', () => {
    assert.deepEqual(sanitizeThemeOverrides(null), {});
    assert.deepEqual(sanitizeThemeOverrides(undefined), {});
  });

  it('applies overrides and clears the rest of the overridable tokens', () => {
    const calls: string[] = [];
    const target = {
      setProperty: (name: string, value: string) => calls.push(`set:${name}=${value}`),
      removeProperty: (name: string) => calls.push(`remove:${name}`),
    };
    const applied = applyThemeOverrides(target, { '--brand-red': '#112233' });

    assert.deepEqual(applied, { '--brand-red': '#112233' });
    assert.equal(calls[0], 'set:--brand-red=#112233');
    assert.equal(calls.length, OVERRIDABLE_THEME_TOKENS.length);
    assert.equal(
      calls.filter((call) => call.startsWith('remove:')).length,
      OVERRIDABLE_THEME_TOKENS.length - 1,
    );
  });

  it('resets every overridable token when no overrides are given', () => {
    const calls: string[] = [];
    const target = {
      setProperty: (name: string, value: string) => calls.push(`set:${name}=${value}`),
      removeProperty: (name: string) => calls.push(`remove:${name}`),
    };
    applyThemeOverrides(target, undefined);
    assert.equal(calls.length, OVERRIDABLE_THEME_TOKENS.length);
    assert.ok(calls.every((call) => call.startsWith('remove:')));
  });
});
