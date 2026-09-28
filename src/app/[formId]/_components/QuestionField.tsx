import type { QuestionViewModel } from '@/api/presentation/form/QuestionViewModel';
import { CardField } from './fields/CardField';
import { CheckboxField } from './fields/CheckboxField';
import { DropdownField } from './fields/DropdownField';
import { InputField } from './fields/InputField';
import { ToggleField } from './fields/ToggleField';

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const multiple = (value: string | string[] | undefined) => (Array.isArray(value) ? value : value ? [value] : []);

export function QuestionField({
  question,
  fieldId,
  titleId,
  describedBy,
}: {
  question: QuestionViewModel;
  fieldId: string;
  titleId: string;
  describedBy?: string;
}) {
  const invalid = Boolean(question.error);
  switch (question.type) {
    case 'input':
      return (
        <InputField
          id={fieldId}
          format={question.format ?? 'short_text'}
          placeholder={question.placeholder}
          maxLength={question.maxLength}
          defaultValue={single(question.value)}
          describedBy={describedBy}
          invalid={invalid}
        />
      );
    case 'card':
      return (
        <CardField
          options={question.options ?? []}
          defaultValue={single(question.value)}
          labelledBy={titleId}
          describedBy={describedBy}
          invalid={invalid}
        />
      );
    case 'checkbox':
      return (
        <CheckboxField
          options={question.options ?? []}
          defaultValue={multiple(question.value)}
          labelledBy={titleId}
          describedBy={describedBy}
          invalid={invalid}
        />
      );
    case 'dropdown':
      return (
        <DropdownField
          id={fieldId}
          options={question.options ?? []}
          defaultValue={single(question.value)}
          describedBy={describedBy}
          invalid={invalid}
        />
      );
    case 'toggle':
      return (
        <ToggleField
          label={question.label ?? ''}
          policyUrl={question.policyUrl}
          defaultValue={single(question.value)}
          describedBy={describedBy}
          invalid={invalid}
        />
      );
  }
}
