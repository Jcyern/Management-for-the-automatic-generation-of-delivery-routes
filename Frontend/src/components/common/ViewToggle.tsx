import './ViewToggle.css';

interface ViewToggleOption<T extends string> {
  /** Value emitted when the option is selected. */
  value: T;

  /** Visible label of the option. */
  label: string;
}

interface ViewToggleProps<T extends string> {
  /** Currently selected value. */
  value: T;

  /** Options rendered inside the button group. */
  options: ReadonlyArray<ViewToggleOption<T>>;

  /** Accessible label describing the group. */
  ariaLabel: string;

  /** Callback fired when the selection changes. */
  onChange: (value: T) => void;
}

/**
 * Segmented control used to switch between equivalent report presentations.
 */
export function ViewToggle<T extends string>({
  value,
  options,
  ariaLabel,
  onChange,
}: ViewToggleProps<T>) {
  return (
    <div
      className="view-toggle"
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`view-toggle-button ${
            option.value === value ? 'view-toggle-button--active' : ''
          }`}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
