export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      areas: {
        Row: {
          criado_em: string
          empresa_id: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          empresa_id: string
          id?: string
          nome: string
        }
        Update: {
          criado_em?: string
          empresa_id?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "areas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_user_map: {
        Row: {
          auth_user_id: string
          usuario_id: number
        }
        ComputedFields: never
        Insert: {
          auth_user_id: string
          usuario_id: number
        }
        Update: {
          auth_user_id?: string
          usuario_id?: number
        }
        Relationships: []
      }
      autoavaliacoes: {
        Row: {
          ciclo: string
          concluida_em: string | null
          criado_em: string
          empresa_id: string
          id: string
          modelo_cargo_id: string
          pessoa_id: string
          respostas: NonNullable<Json>
          status: string
        }
        ComputedFields: never
        Insert: {
          ciclo?: string
          concluida_em?: string | null
          criado_em?: string
          empresa_id: string
          id?: string
          modelo_cargo_id: string
          pessoa_id: string
          respostas?: NonNullable<Json>
          status?: string
        }
        Update: {
          ciclo?: string
          concluida_em?: string | null
          criado_em?: string
          empresa_id?: string
          id?: string
          modelo_cargo_id?: string
          pessoa_id?: string
          respostas?: NonNullable<Json>
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "autoavaliacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autoavaliacoes_modelo_cargo_id_fkey"
            columns: ["modelo_cargo_id"]
            isOneToOne: false
            referencedRelation: "modelos_cargo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "autoavaliacoes_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      avaliacao: {
        Row: {
          cargo_referenciado: string | null
          data_avaliacao: string | null
          id: number
          id_lider: number
          id_liderado: number
          media_comportamental: number | null
          media_tecnica: number | null
          nivel_maturidade: string | null
        }
        ComputedFields: never
        Insert: {
          cargo_referenciado?: string | null
          data_avaliacao?: string | null
          id?: number
          id_lider: number
          id_liderado: number
          media_comportamental?: number | null
          media_tecnica?: number | null
          nivel_maturidade?: string | null
        }
        Update: {
          cargo_referenciado?: string | null
          data_avaliacao?: string | null
          id?: number
          id_lider?: number
          id_liderado?: number
          media_comportamental?: number | null
          media_tecnica?: number | null
          nivel_maturidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "avaliacao_cargo_referenciado_fkey"
            columns: ["cargo_referenciado"]
            isOneToOne: false
            referencedRelation: "cargo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_id_lider_fkey"
            columns: ["id_lider"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_id_lider_fkey"
            columns: ["id_lider"]
            isOneToOne: false
            referencedRelation: "v_member_xy"
            referencedColumns: ["liderado_id"]
          },
          {
            foreignKeyName: "avaliacao_id_liderado_fkey"
            columns: ["id_liderado"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_id_liderado_fkey"
            columns: ["id_liderado"]
            isOneToOne: false
            referencedRelation: "v_member_xy"
            referencedColumns: ["liderado_id"]
          },
        ]
      }
      avaliacoes_comportamentais: {
        Row: {
          ciclo: string
          concluida_em: string | null
          criado_em: string
          empresa_id: string
          id: string
          lider_id: string | null
          notas: NonNullable<Json>
          pessoa_id: string
          rascunho_ia: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          ciclo?: string
          concluida_em?: string | null
          criado_em?: string
          empresa_id: string
          id?: string
          lider_id?: string | null
          notas?: NonNullable<Json>
          pessoa_id: string
          rascunho_ia?: Json | null
          status?: string
        }
        Update: {
          ciclo?: string
          concluida_em?: string | null
          criado_em?: string
          empresa_id?: string
          id?: string
          lider_id?: string | null
          notas?: NonNullable<Json>
          pessoa_id?: string
          rascunho_ia?: Json | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "avaliacoes_comportamentais_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_comportamentais_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacoes_comportamentais_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      barreiras: {
        Row: {
          detectada_em: string
          empresa_id: string
          escopo: string
          id: string
          pessoa_id: string | null
          pessoas_afetadas: number | null
          status: string
          superada_em: string | null
          tecnologia: string
          time_id: string
        }
        ComputedFields: never
        Insert: {
          detectada_em?: string
          empresa_id: string
          escopo: string
          id?: string
          pessoa_id?: string | null
          pessoas_afetadas?: number | null
          status?: string
          superada_em?: string | null
          tecnologia: string
          time_id: string
        }
        Update: {
          detectada_em?: string
          empresa_id?: string
          escopo?: string
          id?: string
          pessoa_id?: string | null
          pessoas_afetadas?: number | null
          status?: string
          superada_em?: string | null
          tecnologia?: string
          time_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "barreiras_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "barreiras_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "barreiras_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
        ]
      }
      ciclos_avaliacao: {
        Row: {
          abre_em: string
          ciclo: string
          concluido_em: string | null
          criado_em: string
          empresa_id: string
          id: string
          lider_id: string | null
          pessoa_id: string
          prazo_em: string
          proxima_em: string | null
          status: string
          time_id: string
        }
        ComputedFields: never
        Insert: {
          abre_em: string
          ciclo: string
          concluido_em?: string | null
          criado_em?: string
          empresa_id: string
          id?: string
          lider_id?: string | null
          pessoa_id: string
          prazo_em: string
          proxima_em?: string | null
          status?: string
          time_id: string
        }
        Update: {
          abre_em?: string
          ciclo?: string
          concluido_em?: string | null
          criado_em?: string
          empresa_id?: string
          id?: string
          lider_id?: string | null
          pessoa_id?: string
          prazo_em?: string
          proxima_em?: string | null
          status?: string
          time_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ciclos_avaliacao_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ciclos_avaliacao_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ciclos_avaliacao_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ciclos_avaliacao_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
        ]
      }
      cards: {
        Row: {
          atualizado_na_origem: string | null
          chave_externa: string
          concluido_em: string | null
          criado_em: string
          empresa_id: string
          id: string
          responsavel_id: string | null
          status: string
          time_id: string
          titulo: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          atualizado_na_origem?: string | null
          chave_externa: string
          concluido_em?: string | null
          criado_em?: string
          empresa_id: string
          id?: string
          responsavel_id?: string | null
          status?: string
          time_id: string
          titulo?: string | null
          url: string
        }
        Update: {
          atualizado_na_origem?: string | null
          chave_externa?: string
          concluido_em?: string | null
          criado_em?: string
          empresa_id?: string
          id?: string
          responsavel_id?: string | null
          status?: string
          time_id?: string
          titulo?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "cards_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cards_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cards_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
        ]
      }
      cargo: {
        Row: {
          descricao: string | null
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id: string
          nome: string
        }
        Update: {
          descricao?: string | null
          id?: string
          nome?: string
        }
        Relationships: []
      }
      cargos: {
        Row: {
          area_id: string | null
          cbo_id: string | null
          criado_em: string
          criado_por: string
          descricao: string | null
          empresa_id: string
          id: string
          nivel_ordem: number
          nome: string
          origem: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          cbo_id?: string | null
          criado_em?: string
          criado_por?: string
          descricao?: string | null
          empresa_id: string
          id?: string
          nivel_ordem: number
          nome: string
          origem?: NonNullable<Json>
        }
        Update: {
          area_id?: string | null
          cbo_id?: string | null
          criado_em?: string
          criado_por?: string
          descricao?: string | null
          empresa_id?: string
          id?: string
          nivel_ordem?: number
          nome?: string
          origem?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "cargos_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargos_cbo_id_fkey"
            columns: ["cbo_id"]
            isOneToOne: false
            referencedRelation: "referencias_publicas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogo_base: {
        Row: {
          categoria: string
          categoria_descricao: string | null
          competencia: string
          descricao: string | null
          especializacao: string
          id: string
          rubrica: Json | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          categoria_descricao?: string | null
          competencia: string
          descricao?: string | null
          especializacao: string
          id?: string
          rubrica?: Json | null
          tipo: string
        }
        Update: {
          categoria?: string
          categoria_descricao?: string | null
          competencia?: string
          descricao?: string | null
          especializacao?: string
          id?: string
          rubrica?: Json | null
          tipo?: string
        }
        Relationships: []
      }
      categoria: {
        Row: {
          descricao: string | null
          id: number
          nome: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id?: number
          nome: string
        }
        Update: {
          descricao?: string | null
          id?: number
          nome?: string
        }
        Relationships: []
      }
      categorias: {
        Row: {
          criado_em: string
          descricao: string | null
          empresa_id: string
          id: string
          nome: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          descricao?: string | null
          empresa_id: string
          id?: string
          nome: string
          tipo: string
        }
        Update: {
          criado_em?: string
          descricao?: string | null
          empresa_id?: string
          id?: string
          nome?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "categorias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      competencia: {
        Row: {
          descricao: string | null
          id: number
          id_especializacao: number | null
          nome: string
          tipo: Database["public"]["Enums"]["tipo_competencia_enum"]
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id?: number
          id_especializacao?: number | null
          nome: string
          tipo: Database["public"]["Enums"]["tipo_competencia_enum"]
        }
        Update: {
          descricao?: string | null
          id?: number
          id_especializacao?: number | null
          nome?: string
          tipo?: Database["public"]["Enums"]["tipo_competencia_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "competencia_id_especializacao_fkey"
            columns: ["id_especializacao"]
            isOneToOne: false
            referencedRelation: "especializacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competencia_id_especializacao_fkey"
            columns: ["id_especializacao"]
            isOneToOne: false
            referencedRelation: "v_member_breakdown"
            referencedColumns: ["especializacao_id"]
          },
        ]
      }
      competencias: {
        Row: {
          criado_em: string
          descricao: string | null
          empresa_id: string
          especializacao_id: string | null
          id: string
          nome: string
          rubrica: Json | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          descricao?: string | null
          empresa_id: string
          especializacao_id?: string | null
          id?: string
          nome: string
          rubrica?: Json | null
          tipo: string
        }
        Update: {
          criado_em?: string
          descricao?: string | null
          empresa_id?: string
          especializacao_id?: string | null
          id?: string
          nome?: string
          rubrica?: Json | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "competencias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competencias_especializacao_id_fkey"
            columns: ["especializacao_id"]
            isOneToOne: false
            referencedRelation: "especializacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      comprovacoes: {
        Row: {
          card_id: string | null
          criado_em: string
          empresa_id: string
          etapa_id: string
          id: string
          parecer_ia: string | null
          pessoa_id: string
          status: string
          tipo: string
          url_prova: string | null
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          criado_em?: string
          empresa_id: string
          etapa_id: string
          id?: string
          parecer_ia?: string | null
          pessoa_id: string
          status?: string
          tipo: string
          url_prova?: string | null
        }
        Update: {
          card_id?: string | null
          criado_em?: string
          empresa_id?: string
          etapa_id?: string
          id?: string
          parecer_ia?: string | null
          pessoa_id?: string
          status?: string
          tipo?: string
          url_prova?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comprovacoes_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comprovacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comprovacoes_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comprovacoes_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      conteudos: {
        Row: {
          criado_em: string
          duracao_min: number | null
          empresa_id: string | null
          fornecedor: string
          id: string
          preferido: boolean
          tecnologia: string
          tipo: string
          titulo: string
          trecho: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          duracao_min?: number | null
          empresa_id?: string | null
          fornecedor: string
          id?: string
          preferido?: boolean
          tecnologia: string
          tipo: string
          titulo: string
          trecho?: string | null
          url: string
        }
        Update: {
          criado_em?: string
          duracao_min?: number | null
          empresa_id?: string | null
          fornecedor?: string
          id?: string
          preferido?: boolean
          tecnologia?: string
          tipo?: string
          titulo?: string
          trecho?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "conteudos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_rh: {
        Row: {
          arquivo_path: string
          criado_em: string
          empresa_id: string
          enviado_por: string | null
          erro: string | null
          id: string
          status_extracao: string
          texto: string | null
          tipo_arquivo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          arquivo_path: string
          criado_em?: string
          empresa_id: string
          enviado_por?: string | null
          erro?: string | null
          id?: string
          status_extracao?: string
          texto?: string | null
          tipo_arquivo: string
          titulo: string
        }
        Update: {
          arquivo_path?: string
          criado_em?: string
          empresa_id?: string
          enviado_por?: string | null
          erro?: string | null
          id?: string
          status_extracao?: string
          texto?: string | null
          tipo_arquivo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_rh_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_rh_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas: {
        Row: {
          criado_em: string
          id: string
          missao: string | null
          nome: string
          valores: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          missao?: string | null
          nome: string
          valores?: string | null
        }
        Update: {
          criado_em?: string
          id?: string
          missao?: string | null
          nome?: string
          valores?: string | null
        }
        Relationships: []
      }
      escada_comportamentos: {
        Row: {
          codigo_sfia: string | null
          competencia_id: string
          empresa_id: string
          escada_id: string
          fontes: NonNullable<Json>
          id: string
          ordem: number
          rubrica: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          codigo_sfia?: string | null
          competencia_id: string
          empresa_id: string
          escada_id: string
          fontes?: NonNullable<Json>
          id?: string
          ordem?: number
          rubrica?: NonNullable<Json>
        }
        Update: {
          codigo_sfia?: string | null
          competencia_id?: string
          empresa_id?: string
          escada_id?: string
          fontes?: NonNullable<Json>
          id?: string
          ordem?: number
          rubrica?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "escada_comportamentos_competencia_id_fkey"
            columns: ["competencia_id"]
            isOneToOne: false
            referencedRelation: "competencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escada_comportamentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escada_comportamentos_escada_id_fkey"
            columns: ["escada_id"]
            isOneToOne: false
            referencedRelation: "escadas"
            referencedColumns: ["id"]
          },
        ]
      }
      escada_degraus: {
        Row: {
          cargo_id: string
          empresa_id: string
          escada_id: string
          fontes: NonNullable<Json>
          id: string
          justificativa: string | null
          nivel_tecnico_esperado: string
          sfia_nivel: number
        }
        ComputedFields: never
        Insert: {
          cargo_id: string
          empresa_id: string
          escada_id: string
          fontes?: NonNullable<Json>
          id?: string
          justificativa?: string | null
          nivel_tecnico_esperado: string
          sfia_nivel: number
        }
        Update: {
          cargo_id?: string
          empresa_id?: string
          escada_id?: string
          fontes?: NonNullable<Json>
          id?: string
          justificativa?: string | null
          nivel_tecnico_esperado?: string
          sfia_nivel?: number
        }
        Relationships: [
          {
            foreignKeyName: "escada_degraus_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escada_degraus_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escada_degraus_escada_id_fkey"
            columns: ["escada_id"]
            isOneToOne: false
            referencedRelation: "escadas"
            referencedColumns: ["id"]
          },
        ]
      }
      escada_pesos: {
        Row: {
          cargo_id: string
          competencia_id: string
          empresa_id: string
          escada_id: string
          id: string
          justificativa: string | null
          nivel_esperado: string
          peso: number
        }
        ComputedFields: never
        Insert: {
          cargo_id: string
          competencia_id: string
          empresa_id: string
          escada_id: string
          id?: string
          justificativa?: string | null
          nivel_esperado: string
          peso: number
        }
        Update: {
          cargo_id?: string
          competencia_id?: string
          empresa_id?: string
          escada_id?: string
          id?: string
          justificativa?: string | null
          nivel_esperado?: string
          peso?: number
        }
        Relationships: [
          {
            foreignKeyName: "escada_pesos_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escada_pesos_competencia_id_fkey"
            columns: ["competencia_id"]
            isOneToOne: false
            referencedRelation: "competencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escada_pesos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escada_pesos_escada_id_fkey"
            columns: ["escada_id"]
            isOneToOne: false
            referencedRelation: "escadas"
            referencedColumns: ["id"]
          },
        ]
      }
      escadas: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          criado_em: string
          empresa_id: string
          gerado_por_ia: boolean
          id: string
          modelo_ia: string | null
          resumo: string | null
          status: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          criado_em?: string
          empresa_id: string
          gerado_por_ia?: boolean
          id?: string
          modelo_ia?: string | null
          resumo?: string | null
          status?: string
          versao: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          criado_em?: string
          empresa_id?: string
          gerado_por_ia?: boolean
          id?: string
          modelo_ia?: string | null
          resumo?: string | null
          status?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "escadas_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escadas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      especializacao: {
        Row: {
          descricao: string | null
          id: number
          id_categoria: number
          nome: string
        }
        ComputedFields: never
        Insert: {
          descricao?: string | null
          id?: number
          id_categoria: number
          nome: string
        }
        Update: {
          descricao?: string | null
          id?: number
          id_categoria?: number
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "especializacao_id_categoria_fkey"
            columns: ["id_categoria"]
            isOneToOne: false
            referencedRelation: "categoria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "especializacao_id_categoria_fkey"
            columns: ["id_categoria"]
            isOneToOne: false
            referencedRelation: "v_member_breakdown"
            referencedColumns: ["categoria_id"]
          },
        ]
      }
      especializacoes: {
        Row: {
          categoria_id: string
          criado_em: string
          descricao: string | null
          empresa_id: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          categoria_id: string
          criado_em?: string
          descricao?: string | null
          empresa_id: string
          id?: string
          nome: string
        }
        Update: {
          categoria_id?: string
          criado_em?: string
          descricao?: string | null
          empresa_id?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "especializacoes_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "especializacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      etapas: {
        Row: {
          ajuste_motivo: string | null
          barreira_id: string | null
          competencia_id: string | null
          comprovada_em: string | null
          conteudo_id: string | null
          criado_em: string
          empresa_id: string
          id: string
          objetivo: string
          origem: string
          passo: string
          passos: NonNullable<Json>
          pessoa_id: string
          prioridade: number
          status: string
          tecnologia: string
          trilha_id: string
          ultimo_avanco_em: string
        }
        ComputedFields: never
        Insert: {
          ajuste_motivo?: string | null
          barreira_id?: string | null
          competencia_id?: string | null
          comprovada_em?: string | null
          conteudo_id?: string | null
          criado_em?: string
          empresa_id: string
          id?: string
          objetivo: string
          origem: string
          passo?: string
          passos: NonNullable<Json>
          pessoa_id: string
          prioridade: number
          status?: string
          tecnologia: string
          trilha_id: string
          ultimo_avanco_em?: string
        }
        Update: {
          ajuste_motivo?: string | null
          barreira_id?: string | null
          competencia_id?: string | null
          comprovada_em?: string | null
          conteudo_id?: string | null
          criado_em?: string
          empresa_id?: string
          id?: string
          objetivo?: string
          origem?: string
          passo?: string
          passos?: NonNullable<Json>
          pessoa_id?: string
          prioridade?: number
          status?: string
          tecnologia?: string
          trilha_id?: string
          ultimo_avanco_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "etapas_barreira_id_fkey"
            columns: ["barreira_id"]
            isOneToOne: false
            referencedRelation: "barreiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapas_competencia_id_fkey"
            columns: ["competencia_id"]
            isOneToOne: false
            referencedRelation: "competencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapas_conteudo_id_fkey"
            columns: ["conteudo_id"]
            isOneToOne: false
            referencedRelation: "conteudos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapas_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapas_trilha_id_fkey"
            columns: ["trilha_id"]
            isOneToOne: false
            referencedRelation: "trilhas"
            referencedColumns: ["id"]
          },
        ]
      }
      evidencias: {
        Row: {
          competencia_id: string | null
          criado_em: string
          descricao: string
          empresa_id: string
          forca: number
          id: string
          nivel: string | null
          origem_id: string
          origem_tipo: string
          pessoa_id: string
          tecnologia: string | null
          tipo: string
          url_origem: string | null
        }
        ComputedFields: never
        Insert: {
          competencia_id?: string | null
          criado_em?: string
          descricao: string
          empresa_id: string
          forca: number
          id?: string
          nivel?: string | null
          origem_id: string
          origem_tipo: string
          pessoa_id: string
          tecnologia?: string | null
          tipo: string
          url_origem?: string | null
        }
        Update: {
          competencia_id?: string | null
          criado_em?: string
          descricao?: string
          empresa_id?: string
          forca?: number
          id?: string
          nivel?: string | null
          origem_id?: string
          origem_tipo?: string
          pessoa_id?: string
          tecnologia?: string | null
          tipo?: string
          url_origem?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evidencias_competencia_id_fkey"
            columns: ["competencia_id"]
            isOneToOne: false
            referencedRelation: "competencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidencias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidencias_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      interesses: {
        Row: {
          competencia_id: string | null
          criado_em: string
          empresa_id: string
          id: string
          pessoa_id: string
          tema_livre: string | null
        }
        ComputedFields: never
        Insert: {
          competencia_id?: string | null
          criado_em?: string
          empresa_id: string
          id?: string
          pessoa_id: string
          tema_livre?: string | null
        }
        Update: {
          competencia_id?: string | null
          criado_em?: string
          empresa_id?: string
          id?: string
          pessoa_id?: string
          tema_livre?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interesses_competencia_id_fkey"
            columns: ["competencia_id"]
            isOneToOne: false
            referencedRelation: "competencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interesses_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interesses_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      lider_liderado: {
        Row: {
          criado_em: string | null
          id: number
          lider_id: number
          liderado_id: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string | null
          id?: number
          lider_id: number
          liderado_id: number
        }
        Update: {
          criado_em?: string | null
          id?: number
          lider_id?: number
          liderado_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "lider_liderado_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lider_liderado_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "v_member_xy"
            referencedColumns: ["liderado_id"]
          },
          {
            foreignKeyName: "lider_liderado_liderado_id_fkey"
            columns: ["liderado_id"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lider_liderado_liderado_id_fkey"
            columns: ["liderado_id"]
            isOneToOne: false
            referencedRelation: "v_member_xy"
            referencedColumns: ["liderado_id"]
          },
        ]
      }
      maturidade_calculos: {
        Row: {
          calculado_em: string
          empresa_id: string
          id: string
          modelo_cargo_id: string
          nivel: string
          nivel_comportamental: string
          nivel_tecnico: string
          pessoa_id: string
          por_competencia: NonNullable<Json>
          prontidao_pct: number
        }
        ComputedFields: never
        Insert: {
          calculado_em?: string
          empresa_id: string
          id?: string
          modelo_cargo_id: string
          nivel: string
          nivel_comportamental: string
          nivel_tecnico: string
          pessoa_id: string
          por_competencia: NonNullable<Json>
          prontidao_pct: number
        }
        Update: {
          calculado_em?: string
          empresa_id?: string
          id?: string
          modelo_cargo_id?: string
          nivel?: string
          nivel_comportamental?: string
          nivel_tecnico?: string
          pessoa_id?: string
          por_competencia?: NonNullable<Json>
          prontidao_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "maturidade_calculos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maturidade_calculos_modelo_cargo_id_fkey"
            columns: ["modelo_cargo_id"]
            isOneToOne: false
            referencedRelation: "modelos_cargo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maturidade_calculos_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      membros_time: {
        Row: {
          criado_em: string
          empresa_id: string
          id: string
          papel: string
          pessoa_id: string
          time_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          empresa_id: string
          id?: string
          papel?: string
          pessoa_id: string
          time_id: string
        }
        Update: {
          criado_em?: string
          empresa_id?: string
          id?: string
          papel?: string
          pessoa_id?: string
          time_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membros_time_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membros_time_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membros_time_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
        ]
      }
      modelo_competencias: {
        Row: {
          competencia_id: string
          empresa_id: string
          fontes: NonNullable<Json>
          id: string
          justificativa_peso: string | null
          modelo_cargo_id: string
          nivel_esperado: string | null
          ordem: number
          peso: number
        }
        ComputedFields: never
        Insert: {
          competencia_id: string
          empresa_id: string
          fontes?: NonNullable<Json>
          id?: string
          justificativa_peso?: string | null
          modelo_cargo_id: string
          nivel_esperado?: string | null
          ordem?: number
          peso?: number
        }
        Update: {
          competencia_id?: string
          empresa_id?: string
          fontes?: NonNullable<Json>
          id?: string
          justificativa_peso?: string | null
          modelo_cargo_id?: string
          nivel_esperado?: string | null
          ordem?: number
          peso?: number
        }
        Relationships: [
          {
            foreignKeyName: "modelo_competencias_competencia_id_fkey"
            columns: ["competencia_id"]
            isOneToOne: false
            referencedRelation: "competencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modelo_competencias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modelo_competencias_modelo_cargo_id_fkey"
            columns: ["modelo_cargo_id"]
            isOneToOne: false
            referencedRelation: "modelos_cargo"
            referencedColumns: ["id"]
          },
        ]
      }
      modelos_cargo: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          cargo_id: string
          categoria_id: string | null
          chave_composicao: string | null
          criado_em: string
          empresa_id: string
          gerado_por_ia: boolean
          id: string
          modelo_ia: string | null
          resumo: string | null
          status: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cargo_id: string
          categoria_id?: string | null
          chave_composicao?: string | null
          criado_em?: string
          empresa_id: string
          gerado_por_ia?: boolean
          id?: string
          modelo_ia?: string | null
          resumo?: string | null
          status?: string
          versao: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          cargo_id?: string
          categoria_id?: string | null
          chave_composicao?: string | null
          criado_em?: string
          empresa_id?: string
          gerado_por_ia?: boolean
          id?: string
          modelo_ia?: string | null
          resumo?: string | null
          status?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "modelos_cargo_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modelos_cargo_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modelos_cargo_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modelos_cargo_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      perfil_competencias: {
        Row: {
          competencia_id: string
          empresa_id: string
          fontes: NonNullable<Json>
          id: string
          justificativa_peso: string | null
          ordem: number
          perfil_id: string
          peso: number
          rubrica: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          competencia_id: string
          empresa_id: string
          fontes?: NonNullable<Json>
          id?: string
          justificativa_peso?: string | null
          ordem?: number
          perfil_id: string
          peso: number
          rubrica?: NonNullable<Json>
        }
        Update: {
          competencia_id?: string
          empresa_id?: string
          fontes?: NonNullable<Json>
          id?: string
          justificativa_peso?: string | null
          ordem?: number
          perfil_id?: string
          peso?: number
          rubrica?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "perfil_competencias_competencia_id_fkey"
            columns: ["competencia_id"]
            isOneToOne: false
            referencedRelation: "competencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfil_competencias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfil_competencias_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis_tecnicos"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis: {
        Row: {
          criado_em: string
          empresa_id: string
          id: string
          perfil: Database["public"]["Enums"]["perfil_tipo"]
          pessoa_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          empresa_id: string
          id?: string
          perfil: Database["public"]["Enums"]["perfil_tipo"]
          pessoa_id: string
        }
        Update: {
          criado_em?: string
          empresa_id?: string
          id?: string
          perfil?: Database["public"]["Enums"]["perfil_tipo"]
          pessoa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfis_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfis_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      perfis_tecnicos: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          categoria_id: string
          comum: boolean
          criado_em: string
          empresa_id: string
          gerado_por_ia: boolean
          id: string
          modelo_ia: string | null
          resumo: string | null
          status: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          categoria_id: string
          comum?: boolean
          criado_em?: string
          empresa_id: string
          gerado_por_ia?: boolean
          id?: string
          modelo_ia?: string | null
          resumo?: string | null
          status?: string
          versao: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          categoria_id?: string
          comum?: boolean
          criado_em?: string
          empresa_id?: string
          gerado_por_ia?: boolean
          id?: string
          modelo_ia?: string | null
          resumo?: string | null
          status?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "perfis_tecnicos_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfis_tecnicos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfis_tecnicos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      perguntas_autoavaliacao: {
        Row: {
          competencia_id: string
          criado_em: string
          empresa_id: string
          gerada_por_ia: boolean
          id: string
          modelo_cargo_id: string
          opcoes: NonNullable<Json>
          ordem: number
          situacao: string
        }
        ComputedFields: never
        Insert: {
          competencia_id: string
          criado_em?: string
          empresa_id: string
          gerada_por_ia?: boolean
          id?: string
          modelo_cargo_id: string
          opcoes: NonNullable<Json>
          ordem: number
          situacao: string
        }
        Update: {
          competencia_id?: string
          criado_em?: string
          empresa_id?: string
          gerada_por_ia?: boolean
          id?: string
          modelo_cargo_id?: string
          opcoes?: NonNullable<Json>
          ordem?: number
          situacao?: string
        }
        Relationships: [
          {
            foreignKeyName: "perguntas_autoavaliacao_competencia_id_fkey"
            columns: ["competencia_id"]
            isOneToOne: false
            referencedRelation: "competencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perguntas_autoavaliacao_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perguntas_autoavaliacao_modelo_cargo_id_fkey"
            columns: ["modelo_cargo_id"]
            isOneToOne: false
            referencedRelation: "modelos_cargo"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes: {
        Row: {
          criada_em: string
          empresa_id: string
          id: string
          lida_em: string | null
          link: string | null
          pessoa_id: string
          texto: string
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          criada_em?: string
          empresa_id: string
          id?: string
          lida_em?: string | null
          link?: string | null
          pessoa_id: string
          texto: string
          tipo: string
          titulo: string
        }
        Update: {
          criada_em?: string
          empresa_id?: string
          id?: string
          lida_em?: string | null
          link?: string | null
          pessoa_id?: string
          texto?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      pessoas: {
        Row: {
          auth_user_id: string | null
          cargo_id: string | null
          categoria_id: string | null
          criado_em: string
          email: string
          empresa_id: string
          entrou_em: string
          foto_path: string | null
          id: string
          nome: string
          primeiro_acesso: boolean
          saiu_em: string | null
          usuario_jira: string | null
          vinculo: Database["public"]["Enums"]["vinculo_tipo"] | null
          visivel_na_busca: boolean
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          cargo_id?: string | null
          categoria_id?: string | null
          criado_em?: string
          email: string
          empresa_id: string
          entrou_em?: string
          foto_path?: string | null
          id?: string
          nome: string
          primeiro_acesso?: boolean
          saiu_em?: string | null
          usuario_jira?: string | null
          vinculo?: Database["public"]["Enums"]["vinculo_tipo"] | null
          visivel_na_busca?: boolean
        }
        Update: {
          auth_user_id?: string | null
          cargo_id?: string | null
          categoria_id?: string | null
          criado_em?: string
          email?: string
          empresa_id?: string
          entrou_em?: string
          foto_path?: string | null
          id?: string
          nome?: string
          primeiro_acesso?: boolean
          saiu_em?: string | null
          usuario_jira?: string | null
          vinculo?: Database["public"]["Enums"]["vinculo_tipo"] | null
          visivel_na_busca?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "pessoas_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pessoas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pessoas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      pontuacao_avaliacao: {
        Row: {
          id: number
          id_avaliacao: number
          id_competencia: number
          peso: number | null
          pontuacao: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          id_avaliacao: number
          id_competencia: number
          peso?: number | null
          pontuacao: number
        }
        Update: {
          id?: number
          id_avaliacao?: number
          id_competencia?: number
          peso?: number | null
          pontuacao?: number
        }
        Relationships: [
          {
            foreignKeyName: "pontuacao_avaliacao_id_avaliacao_fkey"
            columns: ["id_avaliacao"]
            isOneToOne: false
            referencedRelation: "avaliacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pontuacao_avaliacao_id_avaliacao_fkey"
            columns: ["id_avaliacao"]
            isOneToOne: false
            referencedRelation: "latest_evaluation_ids"
            referencedColumns: ["avaliacao_id"]
          },
          {
            foreignKeyName: "pontuacao_avaliacao_id_avaliacao_fkey"
            columns: ["id_avaliacao"]
            isOneToOne: false
            referencedRelation: "v_last_avaliacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pontuacao_avaliacao_id_competencia_fkey"
            columns: ["id_competencia"]
            isOneToOne: false
            referencedRelation: "competencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pontuacao_avaliacao_id_competencia_fkey"
            columns: ["id_competencia"]
            isOneToOne: false
            referencedRelation: "v_team_competency_avg"
            referencedColumns: ["competencia_id"]
          },
        ]
      }
      referencias_publicas: {
        Row: {
          codigo: string
          descricao: string
          id: string
          nivel_max: number | null
          nivel_min: number | null
          tipo: string
          titulo: string
          url: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          descricao: string
          id?: string
          nivel_max?: number | null
          nivel_min?: number | null
          tipo: string
          titulo: string
          url: string
        }
        Update: {
          codigo?: string
          descricao?: string
          id?: string
          nivel_max?: number | null
          nivel_min?: number | null
          tipo?: string
          titulo?: string
          url?: string
        }
        Relationships: []
      }
      registros_card: {
        Row: {
          ajudas: string[]
          atualizado_em: string
          card_id: string
          criado_em: string
          dificuldade: number | null
          empresa_id: string
          id: string
          impedimento: string | null
          impedimento_ate: string | null
          impedimento_desde: string | null
          impedimento_outro: string | null
          impedimento_registrado: string | null
          pessoa_id: string
          tecnologias: string[]
          tema_dificuldade: string | null
          time_id: string
        }
        ComputedFields: never
        Insert: {
          ajudas?: string[]
          atualizado_em?: string
          card_id: string
          criado_em?: string
          dificuldade?: number | null
          empresa_id: string
          id?: string
          impedimento?: string | null
          impedimento_ate?: string | null
          impedimento_desde?: string | null
          impedimento_outro?: string | null
          impedimento_registrado?: string | null
          pessoa_id: string
          tecnologias?: string[]
          tema_dificuldade?: string | null
          time_id: string
        }
        Update: {
          ajudas?: string[]
          atualizado_em?: string
          card_id?: string
          criado_em?: string
          dificuldade?: number | null
          empresa_id?: string
          id?: string
          impedimento?: string | null
          impedimento_ate?: string | null
          impedimento_desde?: string | null
          impedimento_outro?: string | null
          impedimento_registrado?: string | null
          pessoa_id?: string
          tecnologias?: string[]
          tema_dificuldade?: string | null
          time_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "registros_card_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_card_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_card_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registros_card_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
        ]
      }
      resultado_categoria: {
        Row: {
          id: number
          id_avaliacao: number
          id_categoria: number
          media_categoria: number | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          id_avaliacao: number
          id_categoria: number
          media_categoria?: number | null
        }
        Update: {
          id?: number
          id_avaliacao?: number
          id_categoria?: number
          media_categoria?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "resultado_categoria_id_avaliacao_fkey"
            columns: ["id_avaliacao"]
            isOneToOne: false
            referencedRelation: "avaliacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resultado_categoria_id_avaliacao_fkey"
            columns: ["id_avaliacao"]
            isOneToOne: false
            referencedRelation: "latest_evaluation_ids"
            referencedColumns: ["avaliacao_id"]
          },
          {
            foreignKeyName: "resultado_categoria_id_avaliacao_fkey"
            columns: ["id_avaliacao"]
            isOneToOne: false
            referencedRelation: "v_last_avaliacao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resultado_categoria_id_categoria_fkey"
            columns: ["id_categoria"]
            isOneToOne: false
            referencedRelation: "categoria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resultado_categoria_id_categoria_fkey"
            columns: ["id_categoria"]
            isOneToOne: false
            referencedRelation: "v_member_breakdown"
            referencedColumns: ["categoria_id"]
          },
        ]
      }
      rubricas: {
        Row: {
          acao_observavel: string
          empresa_id: string
          id: string
          modelo_competencia_id: string
          nivel: string
        }
        ComputedFields: never
        Insert: {
          acao_observavel: string
          empresa_id: string
          id?: string
          modelo_competencia_id: string
          nivel: string
        }
        Update: {
          acao_observavel?: string
          empresa_id?: string
          id?: string
          modelo_competencia_id?: string
          nivel?: string
        }
        Relationships: [
          {
            foreignKeyName: "rubricas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rubricas_modelo_competencia_id_fkey"
            columns: ["modelo_competencia_id"]
            isOneToOne: false
            referencedRelation: "modelo_competencias"
            referencedColumns: ["id"]
          },
        ]
      }
      sincronizacoes: {
        Row: {
          cards_lidos: number
          empresa_id: string
          erros: NonNullable<Json>
          fim: string | null
          id: string
          iniciada_por: string | null
          inicio: string
          status: string
          time_id: string
        }
        ComputedFields: never
        Insert: {
          cards_lidos?: number
          empresa_id: string
          erros?: NonNullable<Json>
          fim?: string | null
          id?: string
          iniciada_por?: string | null
          inicio?: string
          status?: string
          time_id: string
        }
        Update: {
          cards_lidos?: number
          empresa_id?: string
          erros?: NonNullable<Json>
          fim?: string | null
          id?: string
          iniciada_por?: string | null
          inicio?: string
          status?: string
          time_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sincronizacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sincronizacoes_iniciada_por_fkey"
            columns: ["iniciada_por"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sincronizacoes_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
        ]
      }
      tecnologias: {
        Row: {
          apelidos: string[]
          criado_em: string
          id: string
          nome: string
          palavras_competencia: string[]
        }
        ComputedFields: never
        Insert: {
          apelidos?: string[]
          criado_em?: string
          id?: string
          nome: string
          palavras_competencia?: string[]
        }
        Update: {
          apelidos?: string[]
          criado_em?: string
          id?: string
          nome?: string
          palavras_competencia?: string[]
        }
        Relationships: []
      }
      template_competencia: {
        Row: {
          id: number
          id_cargo: string
          id_competencia: number
          ideal_score: number | null
          peso: number | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          id_cargo: string
          id_competencia: number
          ideal_score?: number | null
          peso?: number | null
        }
        Update: {
          id?: number
          id_cargo?: string
          id_competencia?: number
          ideal_score?: number | null
          peso?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "template_competencia_id_cargo_fkey"
            columns: ["id_cargo"]
            isOneToOne: false
            referencedRelation: "cargo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_competencia_id_competencia_fkey"
            columns: ["id_competencia"]
            isOneToOne: false
            referencedRelation: "competencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "template_competencia_id_competencia_fkey"
            columns: ["id_competencia"]
            isOneToOne: false
            referencedRelation: "v_team_competency_avg"
            referencedColumns: ["competencia_id"]
          },
        ]
      }
      times: {
        Row: {
          area_id: string | null
          criado_em: string
          empresa_id: string
          ferramenta: string
          id: string
          lider_id: string
          nome: string
          projeto_externo: string | null
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          criado_em?: string
          empresa_id: string
          ferramenta?: string
          id?: string
          lider_id: string
          nome: string
          projeto_externo?: string | null
        }
        Update: {
          area_id?: string | null
          criado_em?: string
          empresa_id?: string
          ferramenta?: string
          id?: string
          lider_id?: string
          nome?: string
          projeto_externo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "times_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "times_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "times_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      trilhas: {
        Row: {
          atualizada_em: string
          criado_em: string
          empresa_id: string
          id: string
          pessoa_id: string
        }
        ComputedFields: never
        Insert: {
          atualizada_em?: string
          criado_em?: string
          empresa_id: string
          id?: string
          pessoa_id: string
        }
        Update: {
          atualizada_em?: string
          criado_em?: string
          empresa_id?: string
          id?: string
          pessoa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trilhas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trilhas_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: true
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      uso_ia: {
        Row: {
          criado_em: string
          custo_usd: number
          empresa_id: string | null
          funcionalidade: string
          id: string
          modelo: string
          tokens_entrada: number
          tokens_saida: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          custo_usd: number
          empresa_id?: string | null
          funcionalidade: string
          id?: string
          modelo: string
          tokens_entrada: number
          tokens_saida: number
        }
        Update: {
          criado_em?: string
          custo_usd?: number
          empresa_id?: string | null
          funcionalidade?: string
          id?: string
          modelo?: string
          tokens_entrada?: number
          tokens_saida?: number
        }
        Relationships: [
          {
            foreignKeyName: "uso_ia_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      usuario: {
        Row: {
          ativo: boolean | null
          auth_user_id: string | null
          criado_em: string | null
          data_nascimento: string | null
          email: string
          first_login: boolean | null
          id: number
          id_cargo: string | null
          nome: string
          role: Database["public"]["Enums"]["role_enum"]
          senha_hash: string | null
          sexo: Database["public"]["Enums"]["sexo_enum"]
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          auth_user_id?: string | null
          criado_em?: string | null
          data_nascimento?: string | null
          email: string
          first_login?: boolean | null
          id?: number
          id_cargo?: string | null
          nome: string
          role?: Database["public"]["Enums"]["role_enum"]
          senha_hash?: string | null
          sexo?: Database["public"]["Enums"]["sexo_enum"]
        }
        Update: {
          ativo?: boolean | null
          auth_user_id?: string | null
          criado_em?: string | null
          data_nascimento?: string | null
          email?: string
          first_login?: boolean | null
          id?: number
          id_cargo?: string | null
          nome?: string
          role?: Database["public"]["Enums"]["role_enum"]
          senha_hash?: string | null
          sexo?: Database["public"]["Enums"]["sexo_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "usuario_id_cargo_fkey"
            columns: ["id_cargo"]
            isOneToOne: false
            referencedRelation: "cargo"
            referencedColumns: ["id"]
          },
        ]
      }
      usuario_audit_duplicate_attempts: {
        Row: {
          attempted_at: string | null
          auth_user_id: string | null
          details: Json | null
          email: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string | null
          auth_user_id?: string | null
          details?: Json | null
          email?: string | null
          id?: string
        }
        Update: {
          attempted_at?: string | null
          auth_user_id?: string | null
          details?: Json | null
          email?: string | null
          id?: string
        }
        Relationships: []
      }
    }
    Views: {
      latest_evaluation_ids: {
        Row: {
          avaliacao_id: number | null
          id_liderado: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "avaliacao_id_liderado_fkey"
            columns: ["id_liderado"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_id_liderado_fkey"
            columns: ["id_liderado"]
            isOneToOne: false
            referencedRelation: "v_member_xy"
            referencedColumns: ["liderado_id"]
          },
        ]
      }
      v_last_avaliacao: {
        Row: {
          cargo_referenciado: string | null
          data_avaliacao: string | null
          id: number | null
          id_lider: number | null
          id_liderado: number | null
          media_comportamental: number | null
          media_tecnica: number | null
          nivel_maturidade: string | null
          rn: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "avaliacao_cargo_referenciado_fkey"
            columns: ["cargo_referenciado"]
            isOneToOne: false
            referencedRelation: "cargo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_id_lider_fkey"
            columns: ["id_lider"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_id_lider_fkey"
            columns: ["id_lider"]
            isOneToOne: false
            referencedRelation: "v_member_xy"
            referencedColumns: ["liderado_id"]
          },
          {
            foreignKeyName: "avaliacao_id_liderado_fkey"
            columns: ["id_liderado"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_id_liderado_fkey"
            columns: ["id_liderado"]
            isOneToOne: false
            referencedRelation: "v_member_xy"
            referencedColumns: ["liderado_id"]
          },
        ]
      }
      v_member_breakdown: {
        Row: {
          categoria: string | null
          categoria_id: number | null
          especializacao: string | null
          especializacao_id: number | null
          id_liderado: number | null
          media: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "avaliacao_id_liderado_fkey"
            columns: ["id_liderado"]
            isOneToOne: false
            referencedRelation: "usuario"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avaliacao_id_liderado_fkey"
            columns: ["id_liderado"]
            isOneToOne: false
            referencedRelation: "v_member_xy"
            referencedColumns: ["liderado_id"]
          },
        ]
      }
      v_member_xy: {
        Row: {
          email: string | null
          liderado_id: number | null
          nome: string | null
          quadrante: string | null
          x_tecnico: number | null
          y_comp: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_team_competency_avg: {
        Row: {
          competencia: string | null
          competencia_id: number | null
          media: number | null
          tipo: Database["public"]["Enums"]["tipo_competencia_enum"] | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      apagar_modelo_do_cargo: { Args: { p_cargo: string }; Returns: number }
      aprovar_escada: { Args: { p_escada: string }; Returns: number }
      aprovar_modelo: { Args: { p_modelo: string }; Returns: undefined }
      aprovar_perfil: { Args: { p_perfil: string }; Returns: number }
      clear_first_login_flag: {
        Args: { p_auth_uid: string }
        Returns: undefined
      }
      abrir_ciclo_agora: { Args: { p_pessoa: string }; Returns: undefined }
      album_da_empresa: {
        Args: Record<PropertyKey, never>
        Returns: { pessoa_id: string; nome: string; cargo: string | null; conquistas: Json; guardada: boolean; foto_path: string | null }[]
      }
      ver_figurinha: { Args: { p_pessoa: string }; Returns: undefined }
      guardar_figurinha: { Args: { p_pessoa: string; p_guardar?: boolean }; Returns: undefined }
      mudar_data_do_ciclo: { Args: { p_data: string; p_pessoa: string }; Returns: undefined }
      colegas_do_time: {
        Args: Record<PropertyKey, never>
        Returns: { id: string; nome: string }[]
      }
      compor_modelos: { Args: { p_empresa: string }; Returns: number }
      concluir_primeiro_acesso: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      configurar_empresa: {
        Args: { p_email_rh: string; p_nome: string }
        Returns: string
      }
      empresa_atual: { Args: Record<PropertyKey, never>; Returns: string }
      garantir_especializacao: {
        Args: { p_categoria: string; p_especializacao: string; p_tipo: string }
        Returns: string
      }
      get_leader_dashboard_data: {
        Args: { p_leader_id: number }
        Returns: Json
      }
      get_leader_id_by_auth_uid: {
        Args: { p_auth_uid: string }
        Returns: number
      }
      get_liderado_dashboard_data: {
        Args: { p_liderado_id: number }
        Returns: Json
      }
      get_my_profile: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativo: boolean | null
          auth_user_id: string | null
          criado_em: string | null
          data_nascimento: string | null
          email: string
          first_login: boolean | null
          id: number
          id_cargo: string | null
          nome: string
          role: Database["public"]["Enums"]["role_enum"]
          senha_hash: string | null
          sexo: Database["public"]["Enums"]["sexo_enum"]
        }[]
        SetofOptions: {
          from: "*"
          to: "usuario"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      definir_minha_foto: { Args: { p_tem_foto: boolean }; Returns: string }
      get_usuario_id_from_auth_uid_definer: {
        Args: { p_auth_uid: string }
        Returns: number
      }
      lidero_time: { Args: { p_time: string }; Returns: boolean }
      minha_sessao: { Args: Record<PropertyKey, never>; Returns: Json }
      nova_versao_escada: { Args: { p_escada: string }; Returns: string }
      nova_versao_modelo: { Args: { p_modelo: string }; Returns: string }
      nova_versao_perfil: { Args: { p_perfil: string }; Returns: string }
      pessoa_atual: { Args: Record<PropertyKey, never>; Returns: string }
      pode_ver: { Args: { p_dado: string; p_pessoa: string }; Returns: boolean }
      rubrica_completa: { Args: { p_rubrica: Json }; Returns: boolean }
      save_evaluation_transaction: {
        Args: {
          p_cargo_ref: string
          p_lider_id: number
          p_liderado_id: number
          p_payload: Json
        }
        Returns: {
          avaliacao_id: number
          maturidade: string
        }[]
      }
      sou_lider_de: { Args: { p_pessoa: string }; Returns: boolean }
      sou_membro_do_time: { Args: { p_time: string }; Returns: boolean }
      tenho_perfil: {
        Args: { p_perfil: Database["public"]["Enums"]["perfil_tipo"] }
        Returns: boolean
      }
    }
    Enums: {
      perfil_tipo: "liderado" | "lider" | "rh" | "diretoria"
      role_enum: "LIDER" | "LIDERADO" | "ADMIN"
      sexo_enum:
        | "MASCULINO"
        | "FEMININO"
        | "OUTRO"
        | "NAO_INFORMADO"
        | "NAO_BINARIO"
      tipo_competencia_enum: "COMPORTAMENTAL" | "TECNICA"
      vinculo_tipo: "estagiario" | "efetivo"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      perfil_tipo: ["liderado", "lider", "rh", "diretoria"],
      role_enum: ["LIDER", "LIDERADO", "ADMIN"],
      sexo_enum: [
        "MASCULINO",
        "FEMININO",
        "OUTRO",
        "NAO_INFORMADO",
        "NAO_BINARIO",
      ],
      tipo_competencia_enum: ["COMPORTAMENTAL", "TECNICA"],
      vinculo_tipo: ["estagiario", "efetivo"],
    },
  },
} as const
