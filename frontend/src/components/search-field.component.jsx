import Icon from './icon.component';

const SearchField = ({ value, onChange, className = '' }) => (
  <label className={`flex h-13 items-center gap-3 rounded-xl bg-mist px-4 text-muted focus-within:outline-3 focus-within:outline-ink ${className}`}>
    <Icon name="search" className="size-5" />
    <input
      type="search"
      aria-label="Search dishes or restaurants"
      placeholder="Search dishes or restaurants"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted"
    />
  </label>
);

export default SearchField;
