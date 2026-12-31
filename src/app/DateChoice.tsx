import { useState } from 'react';
import { daysAgo, germanDate } from '../data/dates';
import { Choice, Field } from '../design/Field';

type DateChoiceProps = { label: string; value: string; error?: string | undefined; onChange: (date: string) => void };

/** Today and yesterday with one tap, any other past day with the calendar. Dates like "31.12.2026". */
export function DateChoice({ label, value, error, onChange }: DateChoiceProps) {
  const [today, yesterday] = [germanDate(new Date()), germanDate(daysAgo(1))];
  const [other, setOther] = useState(value !== today && value !== yesterday);
  return (
    <>
      <Choice
        name="day"
        label={label}
        value={other ? 'other' : value}
        onChoose={(day) => {
          setOther(day === 'other');
          onChange(day === 'other' ? '' : day);
        }}
        options={[
          { value: today, text: 'Heute' },
          { value: yesterday, text: 'Gestern' },
          { value: 'other', text: 'Anderer Tag' },
        ]}
      />
      {other && (
        <Field
          name="date"
          type="date"
          label="Anderer Tag"
          error={error}
          max={today.split('.').reverse().join('-')}
          value={value.split('.').reverse().join('-')}
          onChange={(event) => onChange(event.target.value.split('-').reverse().join('.'))}
        />
      )}
    </>
  );
}
