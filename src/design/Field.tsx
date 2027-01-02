import { type ComponentProps, type ReactNode, useId } from 'react';

type FieldProps = Omit<ComponentProps<'input'>, 'id' | 'className'> & {
  name: string;
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  /** Appears in front of the input, in the same row */
  before?: ReactNode;
  /** Appears directly below the input, above everything that follows */
  children?: ReactNode;
};

/** Input with linked label, hint and error text. */
export function Field({ label, hint, error, before, children, ...input }: FieldProps) {
  const id = useId();
  const description = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <span id={`${id}-hint`} className="muted">
          {hint}
        </span>
      )}
      <div className="anchor">
        {before}
        <input {...input} id={id} aria-invalid={error ? true : undefined} aria-describedby={description || undefined} />
        {children}
      </div>
      {error && (
        <span id={`${id}-error`} className="error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

type ChoiceProps<T extends string> = {
  name: string;
  label: string;
  options: readonly { value: T; text: string }[];
  value: T;
  onChoose: (value: T) => void;
};

/** A few options side by side. Real radio inputs, so arrow keys work. */
export function Choice<T extends string>({ name, label, options, value, onChoose }: ChoiceProps<T>) {
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChoose(option.value)}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Select(props: { label: string; value: string; onChoose: (value: string) => void; children: ReactNode }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <select value={props.value} onChange={(event) => props.onChoose(event.target.value)}>
        {props.children}
      </select>
    </label>
  );
}
