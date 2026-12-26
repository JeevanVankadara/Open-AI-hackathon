const DishFilter = ({ dishes, selected, onSelect }) => (
  <div role="group" aria-label="Filter by dish" className="flex gap-3 overflow-x-auto [scrollbar-width:none] px-5 pt-5 pb-1 md:px-10">
    {dishes.map(({ label, image }) => {
      const isSelected = label === selected;
      return (
        <button
          key={label}
          type="button"
          aria-pressed={isSelected}
          onClick={() => onSelect(isSelected ? null : label)}
          className="flex w-20 shrink-0 flex-col items-center gap-2 rounded-xl py-1 text-sm aria-pressed:bg-sprout aria-pressed:font-semibold aria-pressed:text-leaf"
        >
          <img src={image} alt="" className="size-18" />
          {label}
        </button>
      );
    })}
  </div>
);

export default DishFilter;
