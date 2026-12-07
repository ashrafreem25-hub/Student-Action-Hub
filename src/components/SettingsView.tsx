import React from 'react';
import {
  DensityMode,
  NavLayout,
  PaletteName,
  TextSizeMode,
  ThemeMode,
  UserSettings,
} from '../types';
import { PALETTE_DEFINITIONS } from '../storage';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
  onResetSettings: () => void;
}

const PALETTES: PaletteName[] = ['Sky', 'Mint', 'Lavender', 'Peach', 'Rose', 'Slate'];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetSettings,
}) => {
  const updateField = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    onUpdateSettings({
      ...settings,
      [key]: value,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--density-section-gap)' }}>
      {/* Header */}
      <div className="sah-card flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-semibold" style={{ fontSize: 'var(--font-base)' }}>
          Settings
        </h1>

        <button
          type="button"
          onClick={onResetSettings}
          className="sah-btn-secondary cursor-pointer whitespace-nowrap"
        >
          Reset
        </button>
      </div>

      {/* Color Palette */}
      <section className="sah-card space-y-3">
        <div
          className="px-3.5 py-2 rounded flex items-center justify-between"
          style={{ backgroundColor: 'var(--color-pastel-blue)' }}
        >
          <h2 className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
            Color palette
          </h2>
          <span style={{ fontSize: 'var(--font-xs)', color: 'var(--color-muted)' }}>
            {settings.palette}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {PALETTES.map((pName) => {
            const def = PALETTE_DEFINITIONS[pName];
            const isSelected = settings.palette === pName;
            return (
              <button
                key={pName}
                type="button"
                onClick={() => updateField('palette', pName)}
                className="text-left rounded p-3 transition-colors cursor-pointer flex items-center justify-between gap-2"
                style={{
                  backgroundColor: isSelected
                    ? 'var(--color-pastel-blue)'
                    : 'var(--color-surface)',
                  border: isSelected
                    ? '2px solid var(--color-primary-btn)'
                    : '1px solid var(--color-border)',
                }}
              >
                <span className="font-semibold" style={{ fontSize: 'var(--font-xs)' }}>
                  {pName}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className="w-4 h-4 rounded"
                    style={{
                      backgroundColor: def.lightTint,
                      border: '1px solid var(--color-border)',
                    }}
                  />
                  <span
                    className="w-4 h-4 rounded"
                    style={{
                      backgroundColor: def.buttonColor,
                      border: '1px solid var(--color-border)',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Display, Navigation, Density, Text size */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="sah-card space-y-2.5">
          <div
            className="px-3.5 py-1.5 rounded font-semibold"
            style={{ backgroundColor: 'var(--color-pastel-blue)', fontSize: 'var(--font-xs)' }}
          >
            Theme mode
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'Light' },
                { id: 'dark', label: 'Dark' },
                { id: 'system', label: 'System' },
              ] as { id: ThemeMode; label: string }[]
            ).map((opt) => {
              const active = settings.themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('themeMode', opt.id)}
                  className="py-2 px-3 rounded font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    fontSize: 'var(--font-xs)',
                    backgroundColor: active ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="sah-card space-y-2.5">
          <div
            className="px-3.5 py-1.5 rounded font-semibold"
            style={{ backgroundColor: 'var(--color-pastel-blue)', fontSize: 'var(--font-xs)' }}
          >
            Navigation
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'sidebar', label: 'Sidebar' },
                { id: 'topbar', label: 'Top bar' },
              ] as { id: NavLayout; label: string }[]
            ).map((opt) => {
              const active = settings.navLayout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('navLayout', opt.id)}
                  className="py-2 px-3 rounded font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    fontSize: 'var(--font-xs)',
                    backgroundColor: active ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="sah-card space-y-2.5">
          <div
            className="px-3.5 py-1.5 rounded font-semibold"
            style={{ backgroundColor: 'var(--color-pastel-blue)', fontSize: 'var(--font-xs)' }}
          >
            Density
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'comfortable', label: 'Comfortable' },
                { id: 'compact', label: 'Compact' },
              ] as { id: DensityMode; label: string }[]
            ).map((opt) => {
              const active = settings.density === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('density', opt.id)}
                  className="py-2 px-3 rounded font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    fontSize: 'var(--font-xs)',
                    backgroundColor: active ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        <section className="sah-card space-y-2.5">
          <div
            className="px-3.5 py-1.5 rounded font-semibold"
            style={{ backgroundColor: 'var(--color-pastel-blue)', fontSize: 'var(--font-xs)' }}
          >
            Text size
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'small', label: 'Small' },
                { id: 'medium', label: 'Medium' },
                { id: 'large', label: 'Large' },
              ] as { id: TextSizeMode; label: string }[]
            ).map((opt) => {
              const active = settings.textSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('textSize', opt.id)}
                  className="py-2 px-3 rounded font-semibold cursor-pointer whitespace-nowrap"
                  style={{
                    fontSize: 'var(--font-xs)',
                    backgroundColor: active ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
