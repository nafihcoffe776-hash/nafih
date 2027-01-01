interface DarkProAvatarProps {
  className?: string;
  src?: string;
  alt?: string;
}

export function DarkProAvatar({
  className = 'h-10 w-10',
  src,
  alt = 'Dark Pro profile logo — Make Creative',
}: DarkProAvatarProps) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border border-[#2C313C] bg-black ${className}`}
      aria-label={alt}
      role="img"
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
          draggable={false}
        />
      ) : (
        <svg
          viewBox="0 0 240 240"
          className="h-full w-full"
          aria-hidden="true"
        >
          <rect width="240" height="240" fill="#000000" />
          {/* Crisp vector emblem matching Dark Pro. Make Creative profile mark */}
          <text
            x="116"
            y="119"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="36"
            fontWeight="500"
            letterSpacing="1.8"
            style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
          >
            DARK PR
          </text>
          {/* Decorative stylized O with 4-point sparkle star inside */}
          <circle
            cx="198"
            cy="106.5"
            r="13.5"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.9"
          />
          <path
            d="M198 98.5 L200.1 104.4 L206 106.5 L200.1 108.6 L198 114.5 L195.9 108.6 L190 106.5 L195.9 104.4 Z"
            fill="#FFFFFF"
          />
          {/* Subtle diamond period */}
          <polygon points="219,116 222.5,119.5 219,123 215.5,119.5" fill="#FFFFFF" />
          {/* Delicate connecting loop nod under DA/R */}
          <path
            d="M50 119 C48 128, 63 128, 68 117"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Subtitle: MAKE CREATIVE */}
          <text
            x="120"
            y="141"
            textAnchor="middle"
            fill="#E5E7EB"
            fontSize="9.5"
            fontWeight="400"
            letterSpacing="6.2"
            style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
          >
            MAKE CREATIVE
          </text>
        </svg>
      )}
    </div>
  );
}
