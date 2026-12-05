// O líder remove um liderado do próprio time. Apagar a conta apaga os dados
// individuais em cascata (regra de saída); agregados anônimos não dependem dela.

import { servir, texto } from "../_shared/handler.ts";
import { ErroHttp } from "../_shared/erros.ts";
import { removerConta } from "../_shared/contas.ts";

servir("remover-liderado", { perfis: ["lider"] }, async ({ corpo, pessoa, admin }) => {
  const pessoaId = texto(corpo, "pessoa_id", "o liderado");

  const { data: membro } = await admin
    .from("membros_time")
    .select("pessoa_id, times!inner(lider_id), pessoas!inner(auth_user_id)")
    .eq("pessoa_id", pessoaId)
    .eq("papel", "liderado")
    .eq("times.lider_id", pessoa.id)
    .maybeSingle();
  if (!membro) throw new ErroHttp(403, "Você só remove liderados do seu time.");

  const authUserId = (membro.pessoas as unknown as { auth_user_id: string | null }).auth_user_id;
  if (authUserId) {
    await removerConta(admin, authUserId);
  } else {
    await admin.from("pessoas").delete().eq("id", pessoaId);
  }
  return { ok: true };
});
