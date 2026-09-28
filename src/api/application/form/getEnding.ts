import 'server-only';
import type { FormEnding, FormIntro } from '@/api/domain/form/Form';
import type { HostScope } from '@/api/domain/form/HostScope';
import { toBrandViewModel, type BrandViewModel } from '@/api/presentation/brand/BrandViewModel';
import { loadForm, type FormDeps } from './common';

export async function getEnding(
  deps: FormDeps,
  input: { formId: string; scope: HostScope },
): Promise<{ brand: BrandViewModel; intro: FormIntro; ending: FormEnding }> {
  const form = await loadForm(deps.repo, input.formId, input.scope, true);
  const brand = toBrandViewModel(await deps.repo.findBrand(form.tenantId));
  const redirectUrl =
    form.ending.redirectUrl && /^https:\/\//i.test(form.ending.redirectUrl) ? form.ending.redirectUrl : undefined;
  return { brand, intro: form.intro, ending: { ...form.ending, redirectUrl } };
}
