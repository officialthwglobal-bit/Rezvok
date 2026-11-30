import { RotateCcw, RotateCw } from 'lucide-react';
import type { GuestPlayerProfile, PreviewAngle } from '../types.ts';

interface CharacterPreviewProps {
  readonly profile: GuestPlayerProfile;
  readonly angle: PreviewAngle;
  readonly onAngleChange: (next: PreviewAngle) => void;
}

const ANGLE_LABELS: Readonly<Record<PreviewAngle, string>> = {
  0: 'Front View',
  1: 'Side-Left 3/4',
  2: 'Back View',
  3: 'Side-Right 3/4',
};

/**
 * Lightweight, original procedural geometric character preview inspired by
 * clean architectural block proportions. Zero extra WebGL context overhead.
 */
export function CharacterPreview({ profile, angle, onAngleChange }: CharacterPreviewProps) {
  const isBack = angle === 2;
  const isLeftTurn = angle === 1;
  const isRightTurn = angle === 3;
  const faceShiftX = isLeftTurn ? -6 : isRightTurn ? 6 : 0;

  const rotateLeft = () => {
    onAngleChange(((angle + 3) % 4) as PreviewAngle);
  };

  const rotateRight = () => {
    onAngleChange(((angle + 1) % 4) as PreviewAngle);
  };

  return (
    <div
      data-testid="character-preview-stage"
      data-preview-angle={angle}
      className="flex flex-col items-center justify-between border border-white/10 bg-[#10151f] p-5"
    >
      <div className="flex w-full items-center justify-between text-xs text-[#9aa6bc]">
        <span>{profile.displayName}</span>
        <span>{ANGLE_LABELS[angle]}</span>
      </div>

      <div className="relative my-2 flex h-[215px] w-full items-center justify-center">
        {/* Subtle architectural pedestal grid glow */}
        <svg
          viewBox="0 0 240 270"
          className="h-full w-full max-w-[240px]"
          role="img"
          aria-label={`Character preview for ${profile.displayName} in ${ANGLE_LABELS[angle]}`}
        >
          {/* Architectural stone plinth */}
          <polygon points="44,232 120,210 196,232 120,254" fill="#1e2636" stroke="#313d54" strokeWidth="1.5" />
          <polygon points="44,232 120,254 120,264 44,242" fill="#141a26" />
          <polygon points="196,232 120,254 120,264 196,242" fill="#0f141e" />
          <ellipse cx="120" cy="232" rx="44" ry="11" fill="#07090e" opacity="0.55" />

          {/* Legs */}
          <g>
            {/* Left leg */}
            <rect x="94" y="162" width="22" height="62" rx="2" fill="#1d2432" stroke="#0c0f15" strokeWidth="1.5" />
            <rect x="94" y="214" width="22" height="12" rx="2" fill="#11151d" stroke={profile.trimColor} strokeWidth="1.2" />
            {/* Right leg */}
            <rect x="124" y="162" width="22" height="62" rx="2" fill="#232b3c" stroke="#0c0f15" strokeWidth="1.5" />
            <rect x="124" y="214" width="22" height="12" rx="2" fill="#11151d" stroke={profile.trimColor} strokeWidth="1.2" />
          </g>

          {/* Left Arm */}
          <g transform={isLeftTurn ? 'translate(4,0)' : isRightTurn ? 'translate(-4,0)' : undefined}>
            <rect
              x="66"
              y="98"
              width="20"
              height="60"
              rx="2"
              fill={profile.outfitColor}
              stroke="#0c0f15"
              strokeWidth="1.5"
            />
            <rect x="66" y="144" width="20" height="6" fill={profile.trimColor} />
            <rect x="68" y="150" width="16" height="14" rx="2" fill={profile.skinTone} stroke="#0c0f15" strokeWidth="1.2" />
          </g>

          {/* Right Arm */}
          <g transform={isRightTurn ? 'translate(-4,0)' : isLeftTurn ? 'translate(4,0)' : undefined}>
            <rect
              x="154"
              y="98"
              width="20"
              height="60"
              rx="2"
              fill={profile.outfitColor}
              stroke="#0c0f15"
              strokeWidth="1.5"
            />
            <rect x="154" y="144" width="20" height="6" fill={profile.trimColor} />
            <rect x="156" y="150" width="16" height="14" rx="2" fill={profile.skinTone} stroke="#0c0f15" strokeWidth="1.2" />
          </g>

          {/* Torso / Jacket */}
          <g>
            <rect
              x="88"
              y="94"
              width="64"
              height="70"
              rx="3"
              fill={profile.outfitColor}
              stroke="#0c0f15"
              strokeWidth="1.5"
            />
            {/* Architectural seam highlight */}
            <rect x="90" y="96" width="60" height="4" fill="#ffffff" opacity="0.14" />
            {/* Trim hem */}
            <rect x="88" y="156" width="64" height="6" fill={profile.trimColor} />

            {!isBack ? (
              <>
                {/* Front lapel & inner shirt */}
                <polygon
                  points={`${110 + faceShiftX * 0.4},94 ${130 + faceShiftX * 0.4},94 ${124 + faceShiftX * 0.4},122 ${116 + faceShiftX * 0.4},122`}
                  fill="#e8edf5"
                />
                <line
                  x1={120 + faceShiftX * 0.4}
                  y1="122"
                  x2={120 + faceShiftX * 0.4}
                  y2="156"
                  stroke={profile.trimColor}
                  strokeWidth="2.5"
                />
              </>
            ) : (
              /* Back architectural panel seam */
              <line x1="120" y1="98" x2="120" y2="156" stroke="#0c0f15" strokeWidth="1.5" opacity="0.45" />
            )}

            {/* Accessory: Crossbody Satchel */}
            {profile.accessory === 'satchel' ? (
              <g>
                <line
                  x1={isBack ? 148 : 94}
                  y1="96"
                  x2={isBack ? 94 : 148}
                  y2="156"
                  stroke={profile.trimColor}
                  strokeWidth="5"
                />
                <rect
                  x={isBack ? 86 : 138}
                  y="144"
                  width="22"
                  height="18"
                  rx="2"
                  fill="#181e29"
                  stroke={profile.trimColor}
                  strokeWidth="1.5"
                />
              </g>
            ) : null}
          </g>

          {/* Neck */}
          <rect x="110" y="82" width="20" height="14" fill={profile.skinTone} />

          {/* Head (Geometric Block Proportions) */}
          <g>
            <rect
              x="90"
              y="32"
              width="60"
              height="54"
              rx="4"
              fill={profile.skinTone}
              stroke="#0c0f15"
              strokeWidth="1.5"
            />
            {/* Subtle top bevel */}
            <rect x="92" y="34" width="56" height="4" fill="#ffffff" opacity="0.16" />

            {/* Hair Styles */}
            {isBack ? (
              <rect
                x="88"
                y="28"
                width="64"
                height={profile.hairStyle === 'bob' ? 52 : 42}
                rx="4"
                fill={profile.hairColor}
                stroke="#0c0f15"
                strokeWidth="1.5"
              />
            ) : (
              <>
                {profile.hairStyle === 'cropped' ? (
                  <path
                    d="M88,46 L88,30 Q88,26 94,26 L146,26 Q152,26 152,30 L152,46 L144,42 L96,42 Z"
                    fill={profile.hairColor}
                  />
                ) : null}
                {profile.hairStyle === 'parted' ? (
                  <path
                    d="M88,52 L88,30 Q88,25 94,25 L146,25 Q152,25 152,30 L152,48 L138,40 L114,46 L94,40 Z"
                    fill={profile.hairColor}
                  />
                ) : null}
                {profile.hairStyle === 'bob' ? (
                  <path
                    d="M86,74 L86,32 Q86,25 94,25 L146,25 Q154,25 154,32 L154,74 L145,74 L145,44 L95,44 L95,74 Z"
                    fill={profile.hairColor}
                  />
                ) : null}
                {profile.hairStyle === 'swept' ? (
                  <path
                    d="M88,48 L88,29 Q90,22 104,22 L150,26 Q155,27 154,34 L152,48 L136,39 L102,44 Z"
                    fill={profile.hairColor}
                  />
                ) : null}

                {/* Eyes & Expression */}
                <rect x={103 + faceShiftX} y="54" width="6" height="7" rx="1" fill="#141821" />
                <rect x={104 + faceShiftX} y="55" width="2" height="2" fill="#ffffff" opacity="0.8" />
                <rect x={131 + faceShiftX} y="54" width="6" height="7" rx="1" fill="#141821" />
                <rect x={132 + faceShiftX} y="55" width="2" height="2" fill="#ffffff" opacity="0.8" />

                {/* Subtle Mouth */}
                <rect
                  x={113 + faceShiftX}
                  y="71"
                  width="14"
                  height="2.5"
                  rx="1"
                  fill="#6e4434"
                  opacity="0.7"
                />

                {/* Accessory: Glasses */}
                {profile.accessory === 'glasses' ? (
                  <g stroke="#1b2230" strokeWidth="2.2" fill="rgba(160, 200, 245, 0.22)">
                    <rect x={97 + faceShiftX} y="50" width="18" height="14" rx="2" />
                    <rect x={125 + faceShiftX} y="50" width="18" height="14" rx="2" />
                    <line x1={115 + faceShiftX} y1="56" x2={125 + faceShiftX} y2="56" />
                  </g>
                ) : null}
              </>
            )}

            {/* Accessory: Architectural Cap */}
            {profile.accessory === 'cap' ? (
              <g>
                <rect
                  x="87"
                  y="24"
                  width="66"
                  height="16"
                  rx="3"
                  fill={profile.outfitColor}
                  stroke="#0c0f15"
                  strokeWidth="1.5"
                />
                <rect x="87" y="36" width="66" height="4" fill={profile.trimColor} />
                {!isBack ? (
                  <rect
                    x={92 + faceShiftX}
                    y="38"
                    width="56"
                    height="6"
                    rx="2"
                    fill={profile.outfitColor}
                    stroke="#0c0f15"
                    strokeWidth="1.2"
                  />
                ) : null}
              </g>
            ) : null}
          </g>
        </svg>
      </div>

      <div className="flex w-full items-center justify-center gap-3">
        <button
          type="button"
          onClick={rotateLeft}
          aria-label="Rotate character preview left"
          className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#171d2a] px-4 py-2 text-xs font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1f2738]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Turn Left</span>
        </button>
        <button
          type="button"
          onClick={rotateRight}
          aria-label="Rotate character preview right"
          className="inline-flex min-h-11 items-center gap-2 border border-white/15 bg-[#171d2a] px-4 py-2 text-xs font-medium text-[#e7ecf4] transition-colors hover:border-white/30 hover:bg-[#1f2738]"
        >
          <span>Turn Right</span>
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
