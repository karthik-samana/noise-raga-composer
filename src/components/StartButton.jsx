// src/components/StartButton.jsx
// Prominent start/stop button with animated ring

export function StartButton({ isActive, permissionState, onClick }) {
  const isRequesting = permissionState === 'requesting';
  const isDenied = permissionState === 'denied';

  let label = 'Start Composer';
  let sublabel = 'Grant microphone access';
  let btnColor = '#c9a84c';

  if (isRequesting) {
    label = 'Requesting Access…';
    sublabel = 'Please allow microphone';
    btnColor = '#818cf8';
  } else if (isDenied) {
    label = 'Access Denied';
    sublabel = 'Check browser permissions';
    btnColor = '#fb7185';
  } else if (isActive) {
    label = 'Stop Composer';
    sublabel = 'Click to silence';
    btnColor = '#2dd4bf';
  }

  return (
    <button
      onClick={onClick}
      disabled={isRequesting || isDenied}
      className="relative group flex flex-col items-center justify-center gap-1 
                 w-full py-4 rounded-2xl font-cinzel font-semibold text-base
                 transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        background: `linear-gradient(135deg, ${btnColor}22 0%, ${btnColor}11 100%)`,
        border: `1px solid ${btnColor}55`,
        color: btnColor,
        boxShadow: isActive ? `0 0 30px ${btnColor}33, 0 0 60px ${btnColor}11` : 'none',
      }}
    >
      {/* Animated pulse ring when active */}
      {isActive && (
        <span
          className="absolute inset-0 rounded-2xl"
          style={{
            border: `1px solid ${btnColor}`,
            animation: 'pulse-ring 2s ease-in-out infinite',
          }}
        />
      )}

      <span className="flex items-center gap-2 relative z-10">
        {isActive ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1"/>
            <rect x="14" y="4" width="4" height="16" rx="1"/>
          </svg>
        ) : isRequesting ? (
          <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" strokeOpacity="0.3"/>
            <path d="M12 2a10 10 0 0 1 10 10"/>
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="12" r="10" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" fill="none"/>
            <circle cx="12" cy="12" r="4" fill="currentColor"/>
          </svg>
        )}
        {label}
      </span>
      <span className="text-xs opacity-60 font-sans font-normal relative z-10">{sublabel}</span>
    </button>
  );
}
