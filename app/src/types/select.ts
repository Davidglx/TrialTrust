export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}
export interface SelectFieldProps<T extends string | number> {
  label: string;
  ariaLabel?: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  inline?: boolean;
}
