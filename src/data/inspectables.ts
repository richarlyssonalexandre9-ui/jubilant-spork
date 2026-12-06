/**
 * CONTEÚDO dos objetos inspecionáveis, indexado pelo ID de cada um.
 *
 * - O ID é a identidade permanente do objeto: é usado em saves, flags de narrativa,
 *   gatilhos de missão e na posição dentro do cenário (`src/data/levels/*`).
 * - Formato obrigatório: `<cenario>.<local>.<objeto>` — minúsculas, dígitos e `_`.
 *   Ex.: `casa.sala.foto_familia`.
 * - NUNCA renomeie ou reutilize um ID depois que ele for usado em save/narrativa.
 *   Se o objeto mudar de significado, crie um ID novo.
 * - O tipo `InspectableId` é derivado das chaves abaixo: um ID digitado errado
 *   em qualquer lugar do código é erro de compilação.
 *
 * Textos em pt-BR, primeira pessoa, na voz do protagonista.
 * (Os textos atuais são provisórios e podem ser reescritos livremente.)
 */

export interface InspectableContent {
  /** Nome curto exibido no prompt ("[E] Examinar — <nome>"). */
  readonly name: string;
  /** Texto narrativo, um item por parágrafo. */
  readonly text: readonly string[];
}

export const INSPECTABLE_ID_PATTERN = /^[a-z0-9_]+\.[a-z0-9_]+\.[a-z0-9_]+$/;

export const INSPECTABLES = {
  // ── Casa · andar de cima · quarto ─────────────────────────────────────────
  'casa.quarto.cama': {
    name: 'Cama',
    text: [
      'Os lençóis cheiram a mofo e suor.',
      'Durmo de botas desde que as sirenes pararam. Nunca se sabe quando vai ser preciso correr.',
    ],
  },
  'casa.quarto.diario': {
    name: 'Diário',
    text: [
      'A última entrada tem data de três semanas atrás. Depois disso, só risquinhos — um por dia, como um prisioneiro.',
      '"Se o rádio não disser nada até o fim do mês, eu saio." A letra é minha. Não lembro de ter escrito.',
    ],
  },
  'casa.quarto.mapa': {
    name: 'Mapa da região',
    text: [
      'Um mapa rodoviário velho, preso com tachinhas. Marquei a farmácia, o posto e a ponte com um X vermelho.',
      'Ao lado da ponte, um ponto de interrogação. Em algum momento eu achei que valia a dúvida.',
    ],
  },

  // ── Casa · andar de cima · segundo quarto ─────────────────────────────────
  'casa.quarto2.urso_pelucia': {
    name: 'Urso de pelúcia',
    text: ['Falta um olho. Eu prometi costurar.', 'Deixo a porta deste quarto encostada. Nunca fechada.'],
  },

  // ── Casa · andar de cima · banheiro ───────────────────────────────────────
  'casa.banheiro.espelho': {
    name: 'Espelho rachado',
    text: [
      'A rachadura divide meu rosto em dois. Nenhuma das metades parece ter dormido.',
      'A torneira tosse um pouco de ar e mais nada.',
    ],
  },

  // ── Casa · térreo · sala ──────────────────────────────────────────────────
  'casa.sala.foto_familia': {
    name: 'Porta-retrato',
    text: [
      'Nós três na praia. O vidro trincou bem em cima do meu rosto, o que parece justo.',
      'Não consigo guardar. Também não consigo olhar por muito tempo.',
    ],
  },
  'casa.sala.tv': {
    name: 'Televisor',
    text: [
      'A tela está coberta de poeira.',
      'A última coisa que ela mostrou foi um aviso de emergência, repetido sem parar até a energia cair.',
    ],
  },
  'casa.sala.porta_frente': {
    name: 'Porta da frente',
    text: [
      'Três tábuas, dezoito pregos. Contei duas vezes.',
      'Do outro lado, às vezes, alguma coisa arrasta os pés pela varanda. Hoje, silêncio.',
    ],
  },

  // ── Casa · térreo · cozinha ───────────────────────────────────────────────
  'casa.cozinha.radio': {
    name: 'Rádio',
    text: [
      'As pilhas estão quase mortas. Entre o chiado, de vez em quando, uma voz lendo números. Sempre os mesmos números.',
      'Anotei todos. Ainda não sei o que significam.',
    ],
  },
  'casa.cozinha.geladeira': {
    name: 'Geladeira',
    text: [
      'Desligada há meses. Virou armário — é o único lugar onde os ratos não entram.',
      'Está vazia.',
    ],
  },
  'casa.cozinha.enlatados': {
    name: 'Latas de comida',
    text: [
      'Feijão, milho e uma lata sem rótulo que estou guardando para um dia especial.',
      'Pelas minhas contas, dá para onze dias. Doze, se eu pular o almoço.',
    ],
  },

  // ── Casa · térreo · corredor ──────────────────────────────────────────────
  'casa.corredor.mascara_gas': {
    name: 'Máscara de gás',
    text: ['O filtro está no fim. Talvez aguente mais uma saída — uma, não duas.'],
  },
  'casa.corredor.porta_fundos': {
    name: 'Porta dos fundos',
    text: [
      'Empurrei a estante contra a porta na primeira noite. Nunca mais tirei.',
      'Às vezes acho que ouço batidas. Três, uma pausa. Depois três de novo.',
    ],
  },
} as const satisfies Record<string, InspectableContent>;

/** ID único e estável de um objeto inspecionável. */
export type InspectableId = keyof typeof INSPECTABLES;

export const INSPECTABLE_IDS = Object.keys(INSPECTABLES) as InspectableId[];

export const isInspectableId = (value: string): value is InspectableId => Object.hasOwn(INSPECTABLES, value);

export const getInspectableContent = (id: InspectableId): InspectableContent => INSPECTABLES[id];
