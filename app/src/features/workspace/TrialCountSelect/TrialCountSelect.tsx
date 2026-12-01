import { SelectField } from '../../../components/SelectField/SelectField';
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
  return (
    <SelectRoot>
      <SelectField
        inline
        label="Screen up to"
        ariaLabel="Maximum trials"
        value={value}
        onChange={onChange}
        disabled={disabled}
        options={options}
      />
    </SelectRoot>
  );
}
