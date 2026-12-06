-- Apagar o modelo de um cargo: o RH apaga todas as versões (aprovada,
-- antigas e rascunho), com cards e rubricas. O cargo continua e volta a
-- ficar sem modelo. Não apaga se houver liderados no cargo, porque a
-- maturidade deles é medida por esse modelo; nesse caso, edita-se uma nova
-- versão. As competências continuam no catálogo da empresa.

create function public.apagar_modelo_do_cargo(p_cargo uuid)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_empresa uuid;
  v_pessoas integer;
  v_apagados integer;
begin
  select empresa_id into v_empresa from public.cargos where id = p_cargo;

  if v_empresa is null
     or v_empresa <> public.empresa_atual()
     or not public.tenho_perfil('rh') then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;

  select count(*) into v_pessoas from public.pessoas where cargo_id = p_cargo;
  if v_pessoas > 0 then
    raise exception 'Não dá para apagar: % pessoa(s) estão neste cargo e são avaliadas por este modelo. Edite uma nova versão em vez de apagar.', v_pessoas;
  end if;

  -- Os cards e as rubricas saem em cascata (o gatilho que congela as versões
  -- aprovadas libera a cascata, porque o modelo já não existe).
  delete from public.modelos_cargo where cargo_id = p_cargo;
  get diagnostics v_apagados = row_count;
  return v_apagados;
end;
$$;

revoke execute on function public.apagar_modelo_do_cargo(uuid) from public, anon;
grant execute on function public.apagar_modelo_do_cargo(uuid) to authenticated;
