// Senha temporária para convites (líder e liderado), com gerador criptográfico.

const MINUSCULAS = "abcdefghijkmnopqrstuvwxyz";
const MAIUSCULAS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITOS = "23456789";
const SIMBOLOS = "!@#$%&*-_=+";
const TODOS = MINUSCULAS + MAIUSCULAS + DIGITOS + SIMBOLOS;

function sortear(alfabeto: string, aleatorio: Uint32Array, indice: number): string {
  return alfabeto[aleatorio[indice] % alfabeto.length];
}

/** Gera uma senha com ao menos uma letra minúscula, uma maiúscula, um dígito e um símbolo. */
export function gerarSenhaTemporaria(tamanho = 14): string {
  if (tamanho < 8) throw new Error("A senha temporária precisa de ao menos 8 caracteres.");

  const aleatorio = crypto.getRandomValues(new Uint32Array(tamanho * 2));
  const caracteres = [
    sortear(MINUSCULAS, aleatorio, 0),
    sortear(MAIUSCULAS, aleatorio, 1),
    sortear(DIGITOS, aleatorio, 2),
    sortear(SIMBOLOS, aleatorio, 3),
  ];
  for (let i = 4; i < tamanho; i++) caracteres.push(sortear(TODOS, aleatorio, i));

  // Embaralha (Fisher-Yates) para a posição das classes não ser previsível.
  for (let i = caracteres.length - 1; i > 0; i--) {
    const j = aleatorio[tamanho + i] % (i + 1);
    [caracteres[i], caracteres[j]] = [caracteres[j], caracteres[i]];
  }
  return caracteres.join("");
}
