import 'server-only';
import type { Brand } from '@/api/domain/form/Brand';
import type { Form } from '@/api/domain/form/Form';

export const mockBrands: Brand[] = [
  {
    tenantId: 'tenant-presencia',
    name: 'Presencia',
    legalName: 'Grupo Presencia',
    domain: 'https://presencia.com.br',
    logo: { url: '/brand/presencia-logo.png', alt: 'Presencia' },
    logoOnDark: { url: '/brand/presencia-logo-white.png', alt: 'Presencia' },
    theme: {
      colors: {
        primary: '#f26a10',
        primaryLight: '#fff5ed',
        primaryDark: '#c2410c',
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
      },
    },
  },
  {
    tenantId: 'tenant-soila',
    name: 'Soila',
    domain: 'https://soila.com',
    logo: { url: '/brand/soila-logo-terracota.png', alt: 'Soila Medical Institute' },
    logoOnDark: { url: '/brand/soila-logo-branco.png', alt: 'Soila Medical Institute' },
    logoStyle: 'wordmark',
    legalName: 'Soila Medical Institute',
    theme: {
      colors: {
        primary: '#B56B54',
        primaryLight: '#F6E4DC',
        primaryDark: '#8F5442',
      },
    },
  },
];

const lgpd = {
  id: 'q_lgpd01',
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
    version: 2,
    status: 'published',
    intro: {
      title: 'Diagnóstico do seu negócio',
      tagline: 'Em 3 minutos, descubra quanto tempo a sua agenda pode economizar.',
    },
    questions: [
      {
        id: 'q_nome01',
        type: 'input',
        format: 'short_text',
        title: 'Qual é o seu nome?',
        required: true,
        contactField: 'name',
      },
      {
        id: 'q_email1',
        type: 'input',
        format: 'email',
        title: 'Qual é o seu e-mail?',
        required: true,
        contactField: 'email',
      },
      {
        id: 'q_whats1',
        type: 'input',
        format: 'phone',
        title: 'Qual é o seu WhatsApp?',
        description: 'É por lá que vamos mandar o resultado.',
        required: true,
        contactField: 'phone',
      },
      {
        id: 'q_segm01',
        type: 'card',
        title: 'Qual é o segmento do seu negócio?',
        required: true,
        options: [
          { id: 'o_salao1', label: 'Salão de beleza' },
          { id: 'o_clinic', label: 'Clínica' },
          { id: 'o_estet1', label: 'Estética' },
          { id: 'o_outro1', label: 'Outro' },
        ],
      },
      {
        id: 'q_cana01',
        type: 'checkbox',
        title: 'Por onde seus clientes marcam hoje?',
        required: true,
        maxSelected: 3,
        options: [
          { id: 'o_whats1', label: 'WhatsApp' },
          { id: 'o_insta1', label: 'Instagram' },
          { id: 'o_telef1', label: 'Telefone' },
          { id: 'o_site01', label: 'Site' },
        ],
      },
      {
        id: 'q_equi01',
        type: 'dropdown',
        title: 'Quantas pessoas atendem no seu negócio?',
        required: true,
        options: [
          { id: 'o_solo01', label: 'Só eu' },
          { id: 'o_2a5001', label: '2 a 5' },
          { id: 'o_6a1501', label: '6 a 15' },
          { id: 'o_16mai1', label: 'Mais de 15' },
        ],
      },
      {
        id: 'q_volu01',
        type: 'input',
        format: 'number',
        title: 'Quantos atendimentos por mês, em média?',
        required: false,
      },
      {
        id: 'q_inic01',
        type: 'input',
        format: 'date',
        title: 'Quando você gostaria de começar?',
        required: false,
      },
      {
        id: 'q_desa01',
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
    version: 2,
    status: 'published',
    intro: { title: 'Agende sua avaliação', tagline: 'Deixe seu contato e retornamos ainda hoje.' },
    questions: [
      { id: 'q_nome01', type: 'input', format: 'short_text', title: 'Como podemos te chamar?', required: true },
      { id: 'q_whats1', type: 'input', format: 'phone', title: 'Qual é o seu WhatsApp?', required: true },
      lgpd,
    ],
    ending: { title: 'Obrigado!', description: 'Retornamos em breve.', redirectUrl: 'https://example.com' },
  },
  {
    id: 'fech2026',
    tenantId: 'tenant-presencia',
    version: 2,
    status: 'closed',
    intro: { title: 'Lista de espera', tagline: 'As vagas desta turma já foram preenchidas.' },
    questions: [{ id: 'q_nome01', type: 'input', format: 'short_text', title: 'Qual é o seu nome?', required: true }],
    ending: { title: 'Obrigado!' },
  },
  {
    id: 'soila26a',
    tenantId: 'tenant-soila',
    version: 2,
    status: 'published',
    intro: {
      title: 'Agende sua avaliação',
      tagline: 'Ser a sua melhor versão é como florescer.',
    },
    questions: [
      { id: 'q_nome01', type: 'input', format: 'short_text', title: 'Qual é o seu nome?', required: true },
      { id: 'q_whats1', type: 'input', format: 'phone', title: 'Qual é o seu WhatsApp?', required: true },
      {
        id: 'q_inter1',
        type: 'card',
        title: 'O que você gostaria de cuidar?',
        required: true,
        options: [
          { id: 'o_pele01', label: 'Pele' },
          { id: 'o_horm01', label: 'Equilíbrio hormonal' },
          { id: 'o_corp01', label: 'Corpo' },
        ],
      },
      lgpd,
    ],
    ending: {
      title: 'Recebemos o seu contato',
      description: 'Em breve nossa equipe fala com você.',
      redirectUrl: 'https://wa.me/5545999998888',
      message: '{{saudacao}}! Meu nome é {{q_nome01}} e quero cuidar de {{q_inter1}}.',
      download: {
        url: 'https://res.cloudinary.com/presencia/image/upload/v1/presencia/forms/tenant-soila/guia-soila.pdf',
        label: 'Baixar o guia',
      },
    },
  },
];

/** Simula domínio próprio: http://demo.localhost:3000/demo2026 */
export const mockCustomDomains: Record<string, string> = {
  'demo.localhost': 'tenant-demo',
  'soila.localhost': 'tenant-soila',
};
