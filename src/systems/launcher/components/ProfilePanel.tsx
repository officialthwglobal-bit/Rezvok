import { useState } from 'react';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react';
import type { LauncherCopy } from '../i18n.ts';
import {
  CHARACTER_PRESETS,
  HAIR_COLOR_OPTIONS,
  OUTFIT_COLOR_OPTIONS,
  SKIN_TONE_OPTIONS,
  TRIM_COLOR_OPTIONS,
  type AccessoryId,
  type CharacterPresetId,
  type GuestPlayerProfile,
  type HairStyleId,
  type PreviewAngle,
} from '../types.ts';
import { CharacterPreview } from './CharacterPreview.tsx';

interface ProfilePanelProps {
  readonly copy: LauncherCopy;
  readonly profile: GuestPlayerProfile;
  readonly savedNotice: boolean;
  readonly onApplyPreset: (presetId: CharacterPresetId) => void;
  readonly onUpdateProfile: (patch: Partial<GuestPlayerProfile>) => void;
  readonly onSaveProfile: () => void;
  readonly onResetProfile: () => void;
  readonly onBack: () => void;
}

const HAIR_STYLE_OPTIONS: ReadonlyArray<{ readonly id: HairStyleId; readonly label: string }> = [
  { id: 'cropped', label: 'Cropped' },
  { id: 'parted', label: 'Parted' },
  { id: 'bob', label: 'Bob' },
  { id: 'swept', label: 'Swept' },
];

const ACCESSORY_OPTIONS: ReadonlyArray<{ readonly id: AccessoryId; readonly label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'satchel', label: 'Satchel' },
  { id: 'cap', label: 'Cap' },
];

export function ProfilePanel({
  copy,
  profile,
  savedNotice,
  onApplyPreset,
  onUpdateProfile,
  onSaveProfile,
  onResetProfile,
  onBack,
}: ProfilePanelProps) {
  const [angle, setAngle] = useState<PreviewAngle>(0);

  return (
    <section aria-labelledby="profile-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h1
            id="profile-heading"
            className="font-display text-2xl font-semibold tracking-tight text-[#f4f6fa] sm:text-3xl"
          >
            {copy.profileTitle}
          </h1>
          <p className="mt-1 text-sm text-[#9aa6bc]">{copy.profileSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#151b26] px-4 py-2 text-sm font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1e2636]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{copy.backToMenu}</span>
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Procedural Character Preview */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          <CharacterPreview profile={profile} angle={angle} onAngleChange={setAngle} />
          <p className="text-xs leading-relaxed text-[#8a97ae]">{copy.profileLocalNotice}</p>
        </div>

        {/* Right: Customization Controls */}
        <div className="flex flex-col gap-4 border border-white/10 bg-[#121722] p-5 lg:col-span-7">
          {/* Guest Display Label */}
          <div>
            <label
              htmlFor="guest-display-name"
              className="block text-xs font-medium text-[#9aa6bc]"
            >
              Local Guest Display Name
            </label>
            <input
              id="guest-display-name"
              type="text"
              maxLength={24}
              value={profile.displayName}
              onChange={(event) => onUpdateProfile({ displayName: event.target.value })}
              className="mt-2 min-h-11 w-full border border-white/15 bg-[#0c1018] px-3.5 py-2 text-sm text-[#f4f6fa] focus:border-[#3cb878] focus:outline-none"
            />
          </div>

          {/* Character Presets */}
          <div>
            <p className="text-xs font-medium text-[#9aa6bc]">Character Presets</p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              {CHARACTER_PRESETS.map((preset) => {
                const isSelected = profile.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onApplyPreset(preset.id)}
                    className={`min-h-11 border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-[#2f9e66] bg-[#162326]'
                        : 'border-white/10 bg-[#0e131c] hover:border-white/25'
                    }`}
                  >
                    <p className="text-sm font-medium text-[#f4f6fa]">{preset.label}</p>
                    <p className="mt-0.5 text-xs text-[#8d9ab2]">{preset.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skin Tone */}
          <div>
            <p className="text-xs font-medium text-[#9aa6bc]">Skin Tone</p>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              {SKIN_TONE_OPTIONS.map((swatch) => {
                const active = profile.skinTone === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    aria-label={`Skin tone: ${swatch.label}`}
                    aria-pressed={active}
                    onClick={() => onUpdateProfile({ skinTone: swatch.hex })}
                    className={`flex h-11 w-11 items-center justify-center border transition-transform ${
                      active ? 'scale-105 border-white ring-2 ring-[#2f9e66]' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {active ? <Check className="h-4 w-4 text-[#11151d]" aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Outfit & Trim Colors */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-[#9aa6bc]">Outfit Palette</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {OUTFIT_COLOR_OPTIONS.map((swatch) => {
                  const active = profile.outfitColor === swatch.hex;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      aria-label={`Outfit color: ${swatch.label}`}
                      aria-pressed={active}
                      onClick={() => onUpdateProfile({ outfitColor: swatch.hex })}
                      className={`flex h-10 w-10 items-center justify-center border ${
                        active ? 'border-white ring-2 ring-[#2f9e66]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {active ? <Check className="h-3.5 w-3.5 text-white" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#9aa6bc]">Trim Accent</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {TRIM_COLOR_OPTIONS.map((swatch) => {
                  const active = profile.trimColor === swatch.hex;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      aria-label={`Trim color: ${swatch.label}`}
                      aria-pressed={active}
                      onClick={() => onUpdateProfile({ trimColor: swatch.hex })}
                      className={`flex h-10 w-10 items-center justify-center border ${
                        active ? 'border-white ring-2 ring-[#2f9e66]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {active ? <Check className="h-3.5 w-3.5 text-[#11151d]" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hair Style, Hair Color & Accessory */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-[#9aa6bc]">Hair Style</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {HAIR_STYLE_OPTIONS.map((option) => {
                  const active = profile.hairStyle === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateProfile({ hairStyle: option.id })}
                      className={`min-h-10 border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#2f9e66] bg-[#162326] text-white'
                          : 'border-white/15 bg-[#0e131c] text-[#b4c0d4] hover:border-white/30'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#9aa6bc]">Hair Color</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {HAIR_COLOR_OPTIONS.map((swatch) => {
                  const active = profile.hairColor === swatch.hex;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      aria-label={`Hair color: ${swatch.label}`}
                      aria-pressed={active}
                      onClick={() => onUpdateProfile({ hairColor: swatch.hex })}
                      className={`flex h-10 w-10 items-center justify-center border ${
                        active ? 'border-white ring-2 ring-[#2f9e66]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    >
                      {active ? <Check className="h-3.5 w-3.5 text-white" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#9aa6bc]">Accessory</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ACCESSORY_OPTIONS.map((option) => {
                const active = profile.accessory === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateProfile({ accessory: option.id })}
                    className={`min-h-10 border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#2f9e66] bg-[#162326] text-white'
                        : 'border-white/15 bg-[#0e131c] text-[#b4c0d4] hover:border-white/30'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onSaveProfile}
                className="inline-flex min-h-11 items-center justify-center border-b-[3px] border-[#1d6b44] bg-[#2a8f5b] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#31a368]"
              >
                {copy.saveProfile}
              </button>
              <button
                type="button"
                onClick={onResetProfile}
                className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#151b26] px-4 py-2.5 text-sm font-medium text-[#d5deec] transition-colors hover:border-white/30 hover:bg-[#1e2636]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.resetDefaults}</span>
              </button>
            </div>

            {savedNotice ? (
              <p role="status" className="text-xs font-medium text-[#8ee2b3]">
                {copy.profileSaved}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
