// Gerado pela Supabase CLI a partir do esquema novo. Não edite à mão.
// Para atualizar depois de uma migração (banco local de teste):
//   npx supabase gen types typescript --db-url postgresql://postgres:postgres@127.0.0.1:58432/postgres --schema public > src/shared/lib/database.types.ts


export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "areas": {
                  Row: {
                    "criado_em": string,"empresa_id": string,"id": string,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"empresa_id": string,"id"?: string,"nome": string
                  }
                  Update: {
                    "criado_em"?: string,"empresa_id"?: string,"id"?: string,"nome"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "areas_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                },"cargos": {
                  Row: {
                    "area_id": string | null,"cbo_id": string | null,"criado_em": string,"descricao": string | null,"empresa_id": string,"id": string,"nivel_ordem": number,"nome": string,"origem": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"cbo_id"?: string | null,"criado_em"?: string,"descricao"?: string | null,"empresa_id": string,"id"?: string,"nivel_ordem": number,"nome": string,"origem"?: NonNullable<Json>
                  }
                  Update: {
                    "area_id"?: string | null,"cbo_id"?: string | null,"criado_em"?: string,"descricao"?: string | null,"empresa_id"?: string,"id"?: string,"nivel_ordem"?: number,"nome"?: string,"origem"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "cargos_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cargos_cbo_id_fkey"
      columns: ["cbo_id"]
isOneToOne: false
      referencedRelation: "referencias_publicas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cargos_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                },"catalogo_base": {
                  Row: {
                    "categoria": string,"categoria_descricao": string | null,"competencia": string,"descricao": string | null,"especializacao": string,"id": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "categoria": string,"categoria_descricao"?: string | null,"competencia": string,"descricao"?: string | null,"especializacao": string,"id"?: string,"tipo": string
                  }
                  Update: {
                    "categoria"?: string,"categoria_descricao"?: string | null,"competencia"?: string,"descricao"?: string | null,"especializacao"?: string,"id"?: string,"tipo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"categorias": {
                  Row: {
                    "criado_em": string,"descricao": string | null,"empresa_id": string,"id": string,"nome": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"descricao"?: string | null,"empresa_id": string,"id"?: string,"nome": string,"tipo": string
                  }
                  Update: {
                    "criado_em"?: string,"descricao"?: string | null,"empresa_id"?: string,"id"?: string,"nome"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categorias_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                },"competencias": {
                  Row: {
                    "criado_em": string,"descricao": string | null,"empresa_id": string,"especializacao_id": string | null,"id": string,"nome": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"descricao"?: string | null,"empresa_id": string,"especializacao_id"?: string | null,"id"?: string,"nome": string,"tipo": string
                  }
                  Update: {
                    "criado_em"?: string,"descricao"?: string | null,"empresa_id"?: string,"especializacao_id"?: string | null,"id"?: string,"nome"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "competencias_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "competencias_especializacao_id_fkey"
      columns: ["especializacao_id"]
isOneToOne: false
      referencedRelation: "especializacoes"
      referencedColumns: ["id"]
    }
                  ]
                },"documentos_rh": {
                  Row: {
                    "arquivo_path": string,"criado_em": string,"empresa_id": string,"enviado_por": string | null,"erro": string | null,"id": string,"status_extracao": string,"texto": string | null,"tipo_arquivo": string,"titulo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arquivo_path": string,"criado_em"?: string,"empresa_id": string,"enviado_por"?: string | null,"erro"?: string | null,"id"?: string,"status_extracao"?: string,"texto"?: string | null,"tipo_arquivo": string,"titulo": string
                  }
                  Update: {
                    "arquivo_path"?: string,"criado_em"?: string,"empresa_id"?: string,"enviado_por"?: string | null,"erro"?: string | null,"id"?: string,"status_extracao"?: string,"texto"?: string | null,"tipo_arquivo"?: string,"titulo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "documentos_rh_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documentos_rh_enviado_por_fkey"
      columns: ["enviado_por"]
isOneToOne: false
      referencedRelation: "pessoas"
      referencedColumns: ["id"]
    }
                  ]
                },"empresas": {
                  Row: {
                    "criado_em": string,"id": string,"missao": string | null,"nome": string,"valores": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"id"?: string,"missao"?: string | null,"nome": string,"valores"?: string | null
                  }
                  Update: {
                    "criado_em"?: string,"id"?: string,"missao"?: string | null,"nome"?: string,"valores"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"especializacoes": {
                  Row: {
                    "categoria_id": string,"criado_em": string,"descricao": string | null,"empresa_id": string,"id": string,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "categoria_id": string,"criado_em"?: string,"descricao"?: string | null,"empresa_id": string,"id"?: string,"nome": string
                  }
                  Update: {
                    "categoria_id"?: string,"criado_em"?: string,"descricao"?: string | null,"empresa_id"?: string,"id"?: string,"nome"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "especializacoes_categoria_id_fkey"
      columns: ["categoria_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "especializacoes_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                },"membros_time": {
                  Row: {
                    "criado_em": string,"empresa_id": string,"id": string,"papel": string,"pessoa_id": string,"time_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"empresa_id": string,"id"?: string,"papel"?: string,"pessoa_id": string,"time_id": string
                  }
                  Update: {
                    "criado_em"?: string,"empresa_id"?: string,"id"?: string,"papel"?: string,"pessoa_id"?: string,"time_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "membros_time_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "membros_time_pessoa_id_fkey"
      columns: ["pessoa_id"]
isOneToOne: false
      referencedRelation: "pessoas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "membros_time_time_id_fkey"
      columns: ["time_id"]
isOneToOne: false
      referencedRelation: "times"
      referencedColumns: ["id"]
    }
                  ]
                },"modelo_competencias": {
                  Row: {
                    "competencia_id": string,"empresa_id": string,"fontes": NonNullable<Json>,"id": string,"justificativa_peso": string | null,"modelo_cargo_id": string,"ordem": number,"peso": number
                  }
                  ComputedFields: never
                  Insert: {
                    "competencia_id": string,"empresa_id": string,"fontes"?: NonNullable<Json>,"id"?: string,"justificativa_peso"?: string | null,"modelo_cargo_id": string,"ordem"?: number,"peso"?: number
                  }
                  Update: {
                    "competencia_id"?: string,"empresa_id"?: string,"fontes"?: NonNullable<Json>,"id"?: string,"justificativa_peso"?: string | null,"modelo_cargo_id"?: string,"ordem"?: number,"peso"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "modelo_competencias_competencia_id_fkey"
      columns: ["competencia_id"]
isOneToOne: false
      referencedRelation: "competencias"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "modelo_competencias_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "modelo_competencias_modelo_cargo_id_fkey"
      columns: ["modelo_cargo_id"]
isOneToOne: false
      referencedRelation: "modelos_cargo"
      referencedColumns: ["id"]
    }
                  ]
                },"modelos_cargo": {
                  Row: {
                    "aprovado_em": string | null,"aprovado_por": string | null,"cargo_id": string,"criado_em": string,"empresa_id": string,"gerado_por_ia": boolean,"id": string,"resumo": string | null,"status": string,"versao": number
                  }
                  ComputedFields: never
                  Insert: {
                    "aprovado_em"?: string | null,"aprovado_por"?: string | null,"cargo_id": string,"criado_em"?: string,"empresa_id": string,"gerado_por_ia"?: boolean,"id"?: string,"resumo"?: string | null,"status"?: string,"versao": number
                  }
                  Update: {
                    "aprovado_em"?: string | null,"aprovado_por"?: string | null,"cargo_id"?: string,"criado_em"?: string,"empresa_id"?: string,"gerado_por_ia"?: boolean,"id"?: string,"resumo"?: string | null,"status"?: string,"versao"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "modelos_cargo_aprovado_por_fkey"
      columns: ["aprovado_por"]
isOneToOne: false
      referencedRelation: "pessoas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "modelos_cargo_cargo_id_fkey"
      columns: ["cargo_id"]
isOneToOne: false
      referencedRelation: "cargos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "modelos_cargo_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                },"perfis": {
                  Row: {
                    "criado_em": string,"empresa_id": string,"id": string,"perfil": Database["public"]['Enums']["perfil_tipo"],"pessoa_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"empresa_id": string,"id"?: string,"perfil": Database["public"]['Enums']["perfil_tipo"],"pessoa_id": string
                  }
                  Update: {
                    "criado_em"?: string,"empresa_id"?: string,"id"?: string,"perfil"?: Database["public"]['Enums']["perfil_tipo"],"pessoa_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "perfis_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "perfis_pessoa_id_fkey"
      columns: ["pessoa_id"]
isOneToOne: false
      referencedRelation: "pessoas"
      referencedColumns: ["id"]
    }
                  ]
                },"pessoas": {
                  Row: {
                    "auth_user_id": string | null,"cargo_id": string | null,"criado_em": string,"email": string,"empresa_id": string,"entrou_em": string,"id": string,"nome": string,"primeiro_acesso": boolean,"saiu_em": string | null,"usuario_jira": string | null,"vinculo": Database["public"]['Enums']["vinculo_tipo"] | null,"visivel_na_busca": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_user_id"?: string | null,"cargo_id"?: string | null,"criado_em"?: string,"email": string,"empresa_id": string,"entrou_em"?: string,"id"?: string,"nome": string,"primeiro_acesso"?: boolean,"saiu_em"?: string | null,"usuario_jira"?: string | null,"vinculo"?: Database["public"]['Enums']["vinculo_tipo"] | null,"visivel_na_busca"?: boolean
                  }
                  Update: {
                    "auth_user_id"?: string | null,"cargo_id"?: string | null,"criado_em"?: string,"email"?: string,"empresa_id"?: string,"entrou_em"?: string,"id"?: string,"nome"?: string,"primeiro_acesso"?: boolean,"saiu_em"?: string | null,"usuario_jira"?: string | null,"vinculo"?: Database["public"]['Enums']["vinculo_tipo"] | null,"visivel_na_busca"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "pessoas_cargo_id_fkey"
      columns: ["cargo_id"]
isOneToOne: false
      referencedRelation: "cargos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pessoas_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                },"referencias_publicas": {
                  Row: {
                    "codigo": string,"descricao": string,"id": string,"nivel_max": number | null,"nivel_min": number | null,"tipo": string,"titulo": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"descricao": string,"id"?: string,"nivel_max"?: number | null,"nivel_min"?: number | null,"tipo": string,"titulo": string,"url": string
                  }
                  Update: {
                    "codigo"?: string,"descricao"?: string,"id"?: string,"nivel_max"?: number | null,"nivel_min"?: number | null,"tipo"?: string,"titulo"?: string,"url"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rubricas": {
                  Row: {
                    "acao_observavel": string,"empresa_id": string,"id": string,"modelo_competencia_id": string,"nivel": string
                  }
                  ComputedFields: never
                  Insert: {
                    "acao_observavel": string,"empresa_id": string,"id"?: string,"modelo_competencia_id": string,"nivel": string
                  }
                  Update: {
                    "acao_observavel"?: string,"empresa_id"?: string,"id"?: string,"modelo_competencia_id"?: string,"nivel"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rubricas_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rubricas_modelo_competencia_id_fkey"
      columns: ["modelo_competencia_id"]
isOneToOne: false
      referencedRelation: "modelo_competencias"
      referencedColumns: ["id"]
    }
                  ]
                },"times": {
                  Row: {
                    "area_id": string | null,"criado_em": string,"empresa_id": string,"ferramenta": string,"id": string,"lider_id": string,"nome": string,"projeto_externo": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"criado_em"?: string,"empresa_id": string,"ferramenta"?: string,"id"?: string,"lider_id": string,"nome": string,"projeto_externo"?: string | null
                  }
                  Update: {
                    "area_id"?: string | null,"criado_em"?: string,"empresa_id"?: string,"ferramenta"?: string,"id"?: string,"lider_id"?: string,"nome"?: string,"projeto_externo"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "times_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "times_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "times_lider_id_fkey"
      columns: ["lider_id"]
isOneToOne: false
      referencedRelation: "pessoas"
      referencedColumns: ["id"]
    }
                  ]
                },"uso_ia": {
                  Row: {
                    "criado_em": string,"custo_usd": number,"empresa_id": string | null,"funcionalidade": string,"id": string,"modelo": string,"tokens_entrada": number,"tokens_saida": number
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"custo_usd": number,"empresa_id"?: string | null,"funcionalidade": string,"id"?: string,"modelo": string,"tokens_entrada": number,"tokens_saida": number
                  }
                  Update: {
                    "criado_em"?: string,"custo_usd"?: number,"empresa_id"?: string | null,"funcionalidade"?: string,"id"?: string,"modelo"?: string,"tokens_entrada"?: number,"tokens_saida"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "uso_ia_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "apagar_modelo_do_cargo":
{ Args: { "p_cargo": string }; Returns: number
                           },
"aprovar_modelo":
{ Args: { "p_modelo": string }; Returns: undefined
                           },
"concluir_primeiro_acesso":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"configurar_empresa":
{ Args: { "p_email_rh": string,"p_nome": string }; Returns: string
                           },
"empresa_atual":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"garantir_especializacao":
{ Args: { "p_categoria": string,"p_especializacao": string,"p_tipo": string }; Returns: string
                           },
"lidero_time":
{ Args: { "p_time": string }; Returns: boolean
                           },
"minha_sessao":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"nova_versao_modelo":
{ Args: { "p_modelo": string }; Returns: string
                           },
"pessoa_atual":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"sou_lider_de":
{ Args: { "p_pessoa": string }; Returns: boolean
                           },
"sou_membro_do_time":
{ Args: { "p_time": string }; Returns: boolean
                           },
"tenho_perfil":
{ Args: { "p_perfil": Database["public"]['Enums']["perfil_tipo"] }; Returns: boolean
                           }
          }
          Enums: {
            "perfil_tipo": "liderado"|"lider"|"rh"|"diretoria","vinculo_tipo": "estagiario"|"efetivo"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "perfil_tipo": ["liderado", "lider", "rh", "diretoria"],"vinculo_tipo": ["estagiario", "efetivo"]
          }
        }
} as const
