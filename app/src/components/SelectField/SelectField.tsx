import { useId } from 'react';
import Select from 'react-select';
import type { SelectFieldProps } from '../../types/select';
import { SelectRoot } from './SelectField.styles';
export function SelectField<T extends string | number>({
  label,
  ariaLabel,
  value,
  options,
  onChange,
  disabled = false,
  inline = false,
}: SelectFieldProps<T>) {
  const id = useId();
  return (
    <SelectRoot style={inline ? { display: 'flex', alignItems: 'center', gap: 10 } : undefined}>
      <label htmlFor={id}>{label}</label>
      <Select
        inputId={id}
        instanceId={id}
        aria-label={ariaLabel ?? label}
        classNamePrefix="trial-select"
        unstyled
        options={options}
        value={options.find((option) => option.value === value)}
        onChange={(option) => {
          if (option) onChange(option.value);
        }}
        isDisabled={disabled}
        isSearchable={false}
        isClearable={false}
        menuPlacement="auto"
        menuShouldScrollIntoView={false}
        components={{ IndicatorSeparator: null }}
      />
    </SelectRoot>
  );
}
