export default function MaltIcon({ className = "w-4 h-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 9h9v8a4 4 0 0 1-4 4h-1a4 4 0 0 1-4-4V9Z" />
      <path d="M16 11h2a2.5 2.5 0 0 1 0 5h-2" />
      <path d="M7 9c0-1.6 1.2-2.6 2.7-2.6.5-1.1 1.7-1.9 3-1.9 1.7 0 3.1 1.3 3.3 3 .5.2.8.8.8 1.5" />
      <path d="M10 13v4" />
      <path d="M13 13v4" />
    </svg>
  );
}
