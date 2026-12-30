// Gerado por npm run banco:tipos. Não edite.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      convidados: {
        Row: {
          criado_em: string;
          evento_id: string;
          id: string;
          isento: boolean;
          nome: string;
          organiza: boolean;
          usuario_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string;
          evento_id: string;
          id?: string;
          isento?: boolean;
          nome: string;
          organiza?: boolean;
          usuario_id?: string | null;
        };
        Update: {
          criado_em?: string;
          evento_id?: string;
          id?: string;
          isento?: boolean;
          nome?: string;
          organiza?: boolean;
          usuario_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "convidados_evento_id_fkey";
            columns: ["evento_id"];
            isOneToOne: false;
            referencedRelation: "eventos";
            referencedColumns: ["id"];
          },
        ];
      };
      eventos: {
        Row: {
          chave_pix: string;
          codigo: string;
          criado_em: string;
          id: string;
          modo: string;
          nome: string;
          onde: string;
          organizador_id: string;
          quando: string;
          tipo_chave: string;
          valor_por_pessoa: number | null;
        };
        ComputedFields: never;
        Insert: {
          chave_pix?: string;
          codigo?: string;
          criado_em?: string;
          id?: string;
          modo?: string;
          nome: string;
          onde?: string;
          organizador_id: string;
          quando?: string;
          tipo_chave?: string;
          valor_por_pessoa?: number | null;
        };
        Update: {
          chave_pix?: string;
          codigo?: string;
          criado_em?: string;
          id?: string;
          modo?: string;
          nome?: string;
          onde?: string;
          organizador_id?: string;
          quando?: string;
          tipo_chave?: string;
          valor_por_pessoa?: number | null;
        };
        Relationships: [];
      };
      itens: {
        Row: {
          convidado_id: string | null;
          criado_em: string;
          evento_id: string;
          feito: boolean;
          id: string;
          nome: string;
        };
        ComputedFields: never;
        Insert: {
          convidado_id?: string | null;
          criado_em?: string;
          evento_id: string;
          feito?: boolean;
          id?: string;
          nome: string;
        };
        Update: {
          convidado_id?: string | null;
          criado_em?: string;
          evento_id?: string;
          feito?: boolean;
          id?: string;
          nome?: string;
        };
        Relationships: [
          {
            foreignKeyName: "itens_evento_id_convidado_id_fkey";
            columns: ["evento_id", "convidado_id"];
            isOneToOne: false;
            referencedRelation: "convidados";
            referencedColumns: ["evento_id", "id"];
          },
          {
            foreignKeyName: "itens_evento_id_fkey";
            columns: ["evento_id"];
            isOneToOne: false;
            referencedRelation: "eventos";
            referencedColumns: ["id"];
          },
        ];
      };
      lancamentos: {
        Row: {
          convidado_id: string;
          criado_em: string;
          descricao: string;
          evento_id: string;
          id: string;
          item_convidado_antes: string | null;
          item_id: string | null;
          tipo: string;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          convidado_id: string;
          criado_em?: string;
          descricao: string;
          evento_id: string;
          id?: string;
          item_convidado_antes?: string | null;
          item_id?: string | null;
          tipo: string;
          valor: number;
        };
        Update: {
          convidado_id?: string;
          criado_em?: string;
          descricao?: string;
          evento_id?: string;
          id?: string;
          item_convidado_antes?: string | null;
          item_id?: string | null;
          tipo?: string;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "lancamentos_evento_id_convidado_id_fkey";
            columns: ["evento_id", "convidado_id"];
            isOneToOne: false;
            referencedRelation: "convidados";
            referencedColumns: ["evento_id", "id"];
          },
          {
            foreignKeyName: "lancamentos_evento_id_fkey";
            columns: ["evento_id"];
            isOneToOne: false;
            referencedRelation: "eventos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lancamentos_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "itens";
            referencedColumns: ["id"];
          },
        ];
      };
      mensagens: {
        Row: {
          convidado_id: string | null;
          criado_em: string;
          desfeita: boolean;
          do_assistente: boolean;
          evento_id: string;
          id: string;
          lancamento_id: string | null;
          rotulo: string | null;
          texto: string;
          valor: number | null;
        };
        ComputedFields: never;
        Insert: {
          convidado_id?: string | null;
          criado_em?: string;
          desfeita?: boolean;
          do_assistente?: boolean;
          evento_id: string;
          id?: string;
          lancamento_id?: string | null;
          rotulo?: string | null;
          texto: string;
          valor?: number | null;
        };
        Update: {
          convidado_id?: string | null;
          criado_em?: string;
          desfeita?: boolean;
          do_assistente?: boolean;
          evento_id?: string;
          id?: string;
          lancamento_id?: string | null;
          rotulo?: string | null;
          texto?: string;
          valor?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "mensagens_evento_id_convidado_id_fkey";
            columns: ["evento_id", "convidado_id"];
            isOneToOne: false;
            referencedRelation: "convidados";
            referencedColumns: ["evento_id", "id"];
          },
          {
            foreignKeyName: "mensagens_evento_id_fkey";
            columns: ["evento_id"];
            isOneToOne: false;
            referencedRelation: "eventos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mensagens_lancamento_id_fkey";
            columns: ["lancamento_id"];
            isOneToOne: false;
            referencedRelation: "lancamentos";
            referencedColumns: ["id"];
          },
        ];
      };
      perfis: {
        Row: {
          criado_em: string;
          id: string;
          nome: string;
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string;
          id: string;
          nome: string;
        };
        Update: {
          criado_em?: string;
          id?: string;
          nome?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      acertar: {
        Args: { p_convidado: string; p_evento: string; p_tipo: string; p_valor: number };
        Returns: undefined;
      };
      adicionar_convidado: { Args: { p_evento: string; p_nome: string }; Returns: undefined };
      adicionar_item: { Args: { p_evento: string; p_nome: string }; Returns: undefined };
      anotar: {
        Args: {
          p_descricao: string;
          p_evento: string;
          p_item: string;
          p_texto: string;
          p_tipo: string;
          p_valor: number;
        };
        Returns: undefined;
      };
      apagar_evento: { Args: { p_evento: string }; Returns: undefined };
      apagar_item: { Args: { p_evento: string; p_item: string }; Returns: undefined };
      apagar_lancamento: { Args: { p_evento: string; p_lancamento: string }; Returns: undefined };
      atribuir_item: {
        Args: { p_convidado: string; p_evento: string; p_item: string };
        Returns: undefined;
      };
      criar_evento: {
        Args: {
          p_chave_pix: string;
          p_convidados: string[];
          p_itens: Json;
          p_modo: string;
          p_nome: string;
          p_onde: string;
          p_quando: string;
          p_tipo_chave: string;
          p_valor: number;
        };
        Returns: string;
      };
      editar_evento: {
        Args: {
          p_chave_pix: string;
          p_evento: string;
          p_modo: string;
          p_nome: string;
          p_onde: string;
          p_quando: string;
          p_tipo_chave: string;
          p_valor: number;
        };
        Returns: undefined;
      };
      entrar_no_evento: {
        Args: { p_codigo: string; p_convidado: string; p_nome: string };
        Returns: undefined;
      };
      isentar_convidado: {
        Args: { p_convidado: string; p_evento: string; p_isento: boolean };
        Returns: undefined;
      };
      marcar_item: {
        Args: { p_evento: string; p_feito: boolean; p_item: string };
        Returns: undefined;
      };
      meus_convites: {
        Args: Record<PropertyKey, never>;
        Returns: {
          convidado_id: string;
          evento_id: string;
        }[];
      };
      salvar_nome: { Args: { p_nome: string }; Returns: undefined };
      tirar_convidado: { Args: { p_convidado: string; p_evento: string }; Returns: undefined };
      trocar_link: { Args: { p_evento: string }; Returns: string };
      ver_convite: { Args: { p_codigo: string }; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
