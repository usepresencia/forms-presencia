import 'server-only';
import type { Brand } from '@/api/domain/form/Brand';
import type { Form } from '@/api/domain/form/Form';

export const mockBrands: Brand[] = [
  {
    tenantId: 'tenant-presencia',
    name: 'Presencia',
    domain: 'https://presencia.com.br',
    logo: { url: '/brand/presencia-logo.png', alt: 'Presencia' },
    logoOnDark: { url: '/brand/presencia-logo-white.png', alt: 'Presencia' },
    theme: {
      colors: {
        primary: '#f26a10',
        primaryLight: '#fff5ed',
        primaryDark: '#c2410c',
        accent: '#f26a10',
        success: '#16a34a',
        successLight: '#dcfce7',
      },
    },
  },
  {
    tenantId: 'tenant-demo',
    name: 'Clínica Demo',
    domain: 'https://example.com',
    theme: {
      colors: {
        primary: '#0f766e',
        primaryLight: '#ccfbf1',
        primaryDark: '#115e59',
        accent: '#0d9488',
        success: '#16a34a',
        successLight: '#dcfce7',
      },
    },
  },
];

const lgpd = {
  id: 'q_lgpd',
  type: 'toggle' as const,
  title: 'Podemos falar com você?',
  required: true,
  label: 'Aceito receber contato sobre este pedido',
  mustBeTrue: true,
  policyUrl: 'https://presencia.com.br/privacidade',
};

export const mockForms: Form[] = [
  {
    id: 'diag2026',
    tenantId: 'tenant-presencia',
    version: 1,
    status: 'published',
    intro: {
      title: 'Diagnóstico do seu negócio',
      tagline: 'Em 3 minutos, descubra quanto tempo a sua agenda pode economizar.',
    },
    questions: [
      {
        id: 'q_nome',
        type: 'input',
        format: 'short_text',
        title: 'Qual é o seu nome?',
        required: true,
        contactField: 'name',
      },
      {
        id: 'q_email',
        type: 'input',
        format: 'email',
        title: 'Qual é o seu e-mail?',
        required: true,
        contactField: 'email',
      },
      {
        id: 'q_whats',
        type: 'input',
        format: 'phone',
        title: 'Qual é o seu WhatsApp?',
        description: 'É por lá que vamos mandar o resultado.',
        required: true,
        contactField: 'phone',
      },
      {
        id: 'q_segmento',
        type: 'card',
        title: 'Qual é o segmento do seu negócio?',
        required: true,
        options: [
          { id: 'salao', label: 'Salão de beleza' },
          { id: 'clinica', label: 'Clínica' },
          { id: 'estetica', label: 'Estética' },
          { id: 'outro', label: 'Outro' },
        ],
      },
      {
        id: 'q_canais',
        type: 'checkbox',
        title: 'Por onde seus clientes marcam hoje?',
        required: true,
        maxSelected: 3,
        options: [
          { id: 'whatsapp', label: 'WhatsApp' },
          { id: 'instagram', label: 'Instagram' },
          { id: 'telefone', label: 'Telefone' },
          { id: 'site', label: 'Site' },
        ],
      },
      {
        id: 'q_equipe',
        type: 'dropdown',
        title: 'Quantas pessoas atendem no seu negócio?',
        required: true,
        options: [
          { id: 'solo', label: 'Só eu' },
          { id: '2a5', label: '2 a 5' },
          { id: '6a15', label: '6 a 15' },
          { id: '16mais', label: 'Mais de 15' },
        ],
      },
      {
        id: 'q_volume',
        type: 'input',
        format: 'number',
        title: 'Quantos atendimentos por mês, em média?',
        required: false,
      },
      {
        id: 'q_inicio',
        type: 'input',
        format: 'date',
        title: 'Quando você gostaria de começar?',
        required: false,
      },
      {
        id: 'q_desafio',
        type: 'input',
        format: 'long_text',
        title: 'Qual é o maior desafio da sua agenda hoje?',
        required: false,
        placeholder: 'Conte com suas palavras',
      },
      lgpd,
    ],
    ending: {
      title: 'Recebemos suas respostas!',
      description: 'Nossa equipe vai falar com você pelo WhatsApp em até 1 dia útil.',
    },
  },
  {
    id: 'demo2026',
    tenantId: 'tenant-demo',
    version: 1,
    status: 'published',
    intro: { title: 'Agende sua avaliação', tagline: 'Deixe seu contato e retornamos ainda hoje.' },
    questions: [
      { id: 'q_nome', type: 'input', format: 'short_text', title: 'Como podemos te chamar?', required: true },
      { id: 'q_whats', type: 'input', format: 'phone', title: 'Qual é o seu WhatsApp?', required: true },
      lgpd,
    ],
    ending: { title: 'Obrigado!', description: 'Retornamos em breve.', redirectUrl: 'https://example.com' },
  },
  {
    id: 'fech2026',
    tenantId: 'tenant-presencia',
    version: 1,
    status: 'closed',
    intro: { title: 'Lista de espera', tagline: 'As vagas desta turma já foram preenchidas.' },
    questions: [{ id: 'q_nome', type: 'input', format: 'short_text', title: 'Qual é o seu nome?', required: true }],
    ending: { title: 'Obrigado!' },
  },
];

/** Simula domínio próprio: http://demo.localhost:3000/demo2026 */
export const mockCustomDomains: Record<string, string> = { 'demo.localhost': 'tenant-demo' };
