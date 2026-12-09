// Cache único do TanStack Query. Fica num módulo próprio para a saída da conta
// limpar os dados da pessoa anterior (useSair), fora de componentes.

import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient();
