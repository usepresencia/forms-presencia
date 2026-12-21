import 'server-only';
import { z } from 'zod';
import { isFormPdfUrl } from './downloadUrl';

const FORM_LIMITS = { questions: 50, options: 20, title: 200, text: 500, label: 120, download: 40 } as const;

const INPUT_FORMATS = ['short_text', 'long_text', 'email', 'phone', 'cpf', 'cnpj', 'number', 'date'] as const;
const CONTACT_FIELDS = ['name', 'email', 'phone'] as const;

const CONTACT_FIELD_FORMAT = { name: 'short_text', email: 'email', phone: 'phone' } as const;

const QUESTION_ID_PATTERN = /^q_[a-z0-9]{6}$/;
const OPTION_ID_PATTERN = /^o_[a-z0-9]{6}$/;

const tooLong = (max: number) => `Use no máximo ${max} caracteres.`;

const requiredText = (max: number, message: string) => z.string().trim().min(1, message).max(max, tooLong(max));

// O admin grava sem os opcionais vazios; o '' aqui só aparece em documento editado à mão.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, tooLong(max))
    .optional()
    .transform((value) => value || undefined);

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(500, tooLong(500))
  .optional()
  .transform((value) => value || undefined)
  .refine((value) => value === undefined || /^https:\/\//i.test(value), 'Use um link que comece com https://.');

// Um PDF fora do formato some da tela final em vez de derrubar o formulário inteiro.
const downloadSchema = z
  .object({
    url: z.string().trim().refine(isFormPdfUrl, 'PDF inválido.'),
    label: requiredText(FORM_LIMITS.download, 'Preencha o texto do botão de download.'),
  })
  .optional()
  .catch(undefined);

const optionSchema = z.object({
  id: z.string().regex(OPTION_ID_PATTERN, 'Id de opção inválido.'),
  label: requiredText(FORM_LIMITS.label, 'Preencha o texto da opção.'),
  description: optionalText(FORM_LIMITS.text),
});

const optionsSchema = z
  .array(optionSchema)
  .min(1, 'Adicione pelo menos uma opção.')
  .max(FORM_LIMITS.options, `Use no máximo ${FORM_LIMITS.options} opções.`);

const questionBase = {
  id: z.string().regex(QUESTION_ID_PATTERN, 'Id de pergunta inválido.'),
  title: requiredText(FORM_LIMITS.title, 'Preencha o título da pergunta.'),
  description: optionalText(FORM_LIMITS.text),
  required: z.boolean(),
};

const questionSchema = z.discriminatedUnion('type', [
  z.object({
    ...questionBase,
    type: z.literal('input'),
    format: z.enum(INPUT_FORMATS),
    placeholder: optionalText(FORM_LIMITS.label),
    contactField: z.enum(CONTACT_FIELDS).optional(),
  }),
  z.object({ ...questionBase, type: z.literal('card'), options: optionsSchema }),
  z.object({ ...questionBase, type: z.literal('dropdown'), options: optionsSchema }),
  z.object({
    ...questionBase,
    type: z.literal('checkbox'),
    options: optionsSchema,
    minSelected: z.number().int().min(1).optional(),
    maxSelected: z.number().int().min(1).optional(),
  }),
  z.object({
    ...questionBase,
    type: z.literal('toggle'),
    label: requiredText(FORM_LIMITS.title, 'Preencha o texto do aceite.'),
    mustBeTrue: z.boolean().optional(),
    policyUrl: optionalHttpsUrl,
  }),
]);

export const formContentSchema = z
  .object({
    intro: z.object({
      title: requiredText(FORM_LIMITS.title, 'Preencha o título do formulário.'),
      tagline: requiredText(FORM_LIMITS.text, 'Preencha a frase de abertura.'),
    }),
    questions: z
      .array(questionSchema)
      .min(1, 'Adicione pelo menos uma pergunta.')
      .max(FORM_LIMITS.questions, `Use no máximo ${FORM_LIMITS.questions} perguntas.`),
    ending: z.object({
      title: requiredText(FORM_LIMITS.title, 'Preencha o título da tela final.'),
      description: optionalText(FORM_LIMITS.text),
      redirectUrl: optionalHttpsUrl,
      /** Texto do link de continuar quando há PDF; sem ele vale "Continuar". */
      redirectLabel: optionalText(FORM_LIMITS.download),
      /** Mensagem pré-preenchida do WhatsApp (link wa.me); inválida some em vez de derrubar o formulário. */
      message: optionalText(FORM_LIMITS.text).catch(undefined),
      download: downloadSchema,
    }),
  })
  .superRefine((content, ctx) => {
    const questionIds = new Set<string>();
    const contactFields = new Set<string>();
    content.questions.forEach((question, index) => {
      const issue = (path: (string | number)[], message: string) =>
        ctx.addIssue({ code: 'custom', path: ['questions', index, ...path], message });

      if (questionIds.has(question.id)) issue(['id'], 'Id de pergunta repetido.');
      questionIds.add(question.id);

      if ('options' in question) {
        const optionIds = new Set<string>();
        question.options.forEach((option, optionIndex) => {
          if (optionIds.has(option.id)) issue(['options', optionIndex, 'id'], 'Id de opção repetido.');
          optionIds.add(option.id);
        });
      }

      if (question.type === 'checkbox') {
        const max = question.maxSelected ?? question.options.length;
        if (question.minSelected !== undefined && question.minSelected > max) {
          issue(['minSelected'], 'O mínimo não pode passar do máximo.');
        }
        if (question.maxSelected !== undefined && question.maxSelected > question.options.length) {
          issue(['maxSelected'], 'O máximo não pode passar do número de opções.');
        }
      }

      if (question.type === 'input' && question.contactField) {
        if (question.format !== CONTACT_FIELD_FORMAT[question.contactField]) {
          issue(['contactField'], 'Esse campo de contato não combina com o formato da pergunta.');
        }
        if (contactFields.has(question.contactField)) {
          issue(['contactField'], 'Esse campo de contato já está em outra pergunta.');
        }
        contactFields.add(question.contactField);
      }
    });
  });

export type FormContentInput = z.input<typeof formContentSchema>;
