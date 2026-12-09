// Estado único do copiloto flutuante (RF24): se o painel está aberto e a
// conversa. Vive só na memória, montado no layout das telas logadas: a conversa
// segue enquanto o líder navega e some ao recarregar, ao sair ou em "Nova
// conversa". Ao backend vão no máximo as 3 últimas trocas; nada é guardado.

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { perguntar, type RespostaCopiloto } from "./api";
import { trocasParaEnviar } from "./copiloto";

export interface MensagemDoCopiloto {
  pergunta: string;
  resposta?: RespostaCopiloto;
}

interface EstadoDoCopiloto {
  aberto: boolean;
  mensagens: MensagemDoCopiloto[];
  carregando: boolean;
  erro: string | null;
  /** Abre o painel; com pergunta, já envia. */
  abrir: (pergunta?: string) => void;
  fechar: () => void;
  enviar: (pergunta: string) => void;
  tentarDeNovo: () => void;
  novaConversa: () => void;
}

const Contexto = createContext<EstadoDoCopiloto | null>(null);

const textoDaResposta = (r: RespostaCopiloto) => r.afirmacoes.map((a) => a.texto).join(" ");

export function CopilotoProvider({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState<MensagemDoCopiloto[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  // Cada envio ganha um número: resposta de uma conversa já limpa é descartada.
  const conversa = useRef(0);
  const atuais = useRef<MensagemDoCopiloto[]>([]);
  atuais.current = mensagens;

  const enviarCom = useCallback(async (pergunta: string, anteriores: MensagemDoCopiloto[]) => {
    const id = conversa.current;
    setErro(null);
    setCarregando(true);
    setMensagens([...anteriores, { pergunta }]);
    const historico = trocasParaEnviar(
      anteriores.filter((m) => m.resposta).map((m) => ({ pergunta: m.pergunta, resposta: textoDaResposta(m.resposta!) })),
    );
    try {
      const resposta = await perguntar(pergunta, historico);
      if (id === conversa.current) setMensagens([...anteriores, { pergunta, resposta }]);
    } catch (e) {
      if (id === conversa.current) setErro(e instanceof Error ? e.message : "O copiloto não respondeu. Tente de novo.");
    } finally {
      if (id === conversa.current) setCarregando(false);
    }
  }, []);

  const respondidas = () => atuais.current.filter((m) => m.resposta);

  const valor = useMemo<EstadoDoCopiloto>(
    () => ({
      aberto,
      mensagens,
      carregando,
      erro,
      abrir: (pergunta) => {
        setAberto(true);
        if (pergunta?.trim()) void enviarCom(pergunta.trim(), respondidas());
      },
      fechar: () => setAberto(false),
      enviar: (pergunta) => void enviarCom(pergunta, respondidas()),
      tentarDeNovo: () => {
        const pendente = atuais.current.find((m) => !m.resposta);
        if (pendente) void enviarCom(pendente.pergunta, respondidas());
      },
      novaConversa: () => {
        conversa.current++;
        setMensagens([]);
        setErro(null);
        setCarregando(false);
      },
    }),
    [aberto, mensagens, carregando, erro, enviarCom],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCopiloto(): EstadoDoCopiloto {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useCopiloto precisa do CopilotoProvider (montado no DashboardLayout).");
  return valor;
}
