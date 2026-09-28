import 'server-only';
import type { FormIntro } from '@/api/domain/form/Form';
import type { HostScope } from '@/api/domain/form/HostScope';
import { toBrandViewModel, type BrandViewModel } from '@/api/presentation/brand/BrandViewModel';
import { loadForm, type FormDeps } from './common';

/** O que a imagem de compartilhamento precisa: marca do tenant e textos de abertura. */
export async function getFormShare(
  deps: FormDeps,
  input: { formId: string; scope: HostScope },
): Promise<{ brand: BrandViewModel; intro: FormIntro }> {
  const form = await loadForm(deps.repo, input.formId, input.scope, true);
  return { brand: toBrandViewModel(await deps.repo.findBrand(form.tenantId)), intro: form.intro };
}
