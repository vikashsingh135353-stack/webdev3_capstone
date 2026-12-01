const Icon = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const Logo = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
    <path fill="var(--primary-solid)" d="M6 2h20a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5H13l-9 6v-7.1A5 5 0 0 1 1 20V7a5 5 0 0 1 5-5Z" />
    <path fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" d="M12.2 10.4a3.9 3.9 0 1 1 5.6 3.7c-1.2.6-1.8 1.2-1.8 2.5" />
    <circle cx="16" cy="20.6" r="1.9" fill="#ffc54d" />
  </svg>
);
export const SearchIcon = () => <Icon><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></Icon>;
export const UpIcon = () => <Icon size={26}><path d="m5 15 7-7 7 7" /></Icon>;
export const CheckIcon = ({ size }) => <Icon size={size}><path d="m4 12.5 5 5L20 6.5" /></Icon>;
export const SunIcon = () => <Icon><circle cx="12" cy="12" r="4.2" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Icon>;
export const MoonIcon = () => <Icon><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" /></Icon>;
export const CloseIcon = () => <Icon size={14}><path d="M6 6l12 12M18 6 6 18" /></Icon>;
