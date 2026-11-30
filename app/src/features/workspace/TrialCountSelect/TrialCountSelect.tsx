import { useId } from 'react';
import Select from 'react-select';
import { SelectRoot } from './TrialCountSelect.styles';
const options = [1, 2, 3, 4, 5].map((value) => ({
  value,
  label: `${value} ${value === 1 ? 'trial' : 'trials'}`,
}));
export function TrialCountSelect({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <SelectRoot>
      <label htmlFor={id}>Screen up to</label>
      <Select
        inputId={id}
        instanceId={id}
        aria-label="Maximum trials"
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
