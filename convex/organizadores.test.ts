import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { api, internal } from './_generated/api';
import schema from './schema';

const modules = import.meta.glob('./**/*.{ts,js}');

const ana = { subject: 'user_ana', email: 'Ana@Exemplo.pt', emailVerified: true, name: 'Ana' };
const rui = { subject: 'user_rui', email: 'rui@exemplo.pt', emailVerified: true, name: 'Rui' };

async function comOrganizadora() {
  const t = convexTest(schema, modules);
  await t.mutation(internal.organizadores.conceder, { email: 'ana@exemplo.pt' });
  return t;
}

describe('permissão de Organizador', () => {
  test('sem sessão: não é Organizador e listar é recusado', async () => {
    const t = await comOrganizadora();
    expect(await t.query(api.organizadores.souOrganizador, {})).toBe(false);
    await expect(t.query(api.organizadores.listar, {})).rejects.toThrow(/SEM_PERMISSAO/);
  });

  test('conta sem permissão: listar é recusado no servidor', async () => {
    const t = await comOrganizadora();
    const comoRui = t.withIdentity(rui);
    expect(await comoRui.query(api.organizadores.souOrganizador, {})).toBe(false);
    await expect(comoRui.query(api.organizadores.listar, {})).rejects.toThrow(/SEM_PERMISSAO/);
  });

  test('Organizador: reconhecido pelo email, sem distinguir maiúsculas', async () => {
    const t = await comOrganizadora();
    const comoAna = t.withIdentity(ana);
    expect(await comoAna.query(api.organizadores.souOrganizador, {})).toBe(true);
    expect(await comoAna.query(api.organizadores.listar, {})).toEqual(['ana@exemplo.pt']);
  });

  test('email não verificado não conta', async () => {
    const t = await comOrganizadora();
    const naoVerificada = t.withIdentity({ ...ana, emailVerified: false });
    expect(await naoVerificada.query(api.organizadores.souOrganizador, {})).toBe(false);
  });

  test('conceder é idempotente e retirar tira a permissão', async () => {
    const t = await comOrganizadora();
    expect(await t.mutation(internal.organizadores.conceder, { email: ' ANA@exemplo.pt ' })).toMatch(/já é/);
    await t.mutation(internal.organizadores.retirar, { email: 'ana@exemplo.pt' });
    expect(await t.withIdentity(ana).query(api.organizadores.souOrganizador, {})).toBe(false);
  });
});
