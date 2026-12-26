const BASE_STYLE = 'flex items-center justify-center gap-2 rounded-xl px-5 font-semibold transition-colors '
  + 'disabled:cursor-not-allowed disabled:bg-mist disabled:text-muted';

const VARIANTS = {
  primary: 'bg-leaf text-white hover:bg-leaf-dark',
  soft: 'bg-sprout text-leaf hover:bg-line',
  light: 'bg-white text-leaf hover:bg-sprout',
  danger: 'text-chilli hover:bg-mist',
};

const SIZES = { large: 'min-h-13', small: 'min-h-11' };

const getButtonStyle = (variant = 'primary', size = 'large') => `${BASE_STYLE} ${VARIANTS[variant]} ${SIZES[size]}`;

export { getButtonStyle };
