import React from 'react';

export const CLINIC_LOGO_SRC =
  '/assets/aistudio/Gemini_Generated_Image_cbe0b0a457e14b24__1__9c87c2a3.jpeg';

/**
 * Minimalist transparent line-art of a mother cradling her baby,
 * crafted to match the clinic's attached emblem so watermarks blend
 * seamlessly on white prescription paper and light/dark app canvases.
 */
export function MotherBabyWatermarkSvg({
  className = 'w-64 h-64',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 240 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Flowing hair & mother silhouette */}
      <path
        d="M95 156C91 128 84 108 75 94C64 78 68 52 88 38C108 24 139 28 152 48C160 60 156 76 146 86"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M84 44C62 56 54 84 62 110C67 125 60 138 52 146"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Mother forehead, nose & kiss */}
      <path
        d="M114 54C128 52 143 60 146 74C148 82 142 90 138 97C135 102 136 108 131 112C125 117 115 114 111 107"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Baby head & profile */}
      <path
        d="M137 114C148 106 164 110 172 122C180 134 176 150 164 159C152 167 135 164 128 152"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Baby arm & hand */}
      <path
        d="M132 148C125 142 118 143 116 149C114 155 121 163 130 168C140 173 153 171 160 163"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Mother cradling arms */}
      <path
        d="M82 138C76 164 84 196 108 214C128 228 156 218 175 190C188 171 192 146 182 128C177 119 167 114 158 115"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M104 166C106 182 118 193 134 192C150 191 164 178 171 162"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Mother shoulder line */}
      <path
        d="M73 166C70 184 71 206 76 226"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Prominent clinic brand logo card displaying the user's attached emblem image.
 */
export function ClinicLogoImage({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  const sizeClass =
    size === 'sm'
      ? 'h-10 w-10 rounded-lg'
      : size === 'lg'
      ? 'h-24 w-24 rounded-2xl'
      : 'h-14 w-14 rounded-xl';

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center border border-[#D9C7C3] bg-[#F6EFECE6] text-[#7B5656] dark:border-stone-700 dark:bg-stone-800 dark:text-[#D5A79F] ${sizeClass} ${className}`}
      >
        <MotherBabyWatermarkSvg className="h-3/4 w-3/4" />
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden border border-[#DFD2CE] bg-[#F8F5F3] shadow-sm dark:border-stone-700 ${sizeClass} ${className}`}
    >
      <img
        src={CLINIC_LOGO_SRC}
        alt="شعار عيادات د. محمد أحمد بهاء الدين للنساء والتوليد"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover object-top"
      />
    </div>
  );
}
