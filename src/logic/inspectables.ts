import { aabb, aabbUnion, type AABB } from '../core/aabb';
import { fromTuple } from '../core/math';
import {
  getInspectableContent,
  INSPECTABLE_ID_PATTERN,
  isInspectableId,
  type InspectableContent,
  type InspectableId,
} from '../data/inspectables';
import type { LevelDef } from '../data/level';

/** Um inspecionável vivo no cenário atual. */
export interface InspectableEntity {
  readonly id: InspectableId;
  /** Área de interação: união das partes do objeto. */
  readonly bounds: AABB;
  readonly content: InspectableContent;
}

/**
 * Registro dos inspecionáveis do cenário carregado, indexado pelo ID.
 * Garante, ao carregar o cenário, que:
 *  - todo ID segue o formato `<cenario>.<local>.<objeto>`;
 *  - todo ID tem conteúdo em `src/data/inspectables.ts`;
 *  - nenhum ID aparece duas vezes no cenário.
 */
export class InspectableRegistry {
  private readonly entities = new Map<InspectableId, InspectableEntity>();

  static fromLevel(level: LevelDef): InspectableRegistry {
    const registry = new InspectableRegistry();
    for (const placement of level.inspectables) {
      const boxes = placement.parts.map((p) => aabb(fromTuple(p.min), fromTuple(p.max)));
      registry.register(placement.id, aabbUnion(boxes));
    }
    return registry;
  }

  register(id: string, bounds: AABB): InspectableEntity {
    if (!INSPECTABLE_ID_PATTERN.test(id)) {
      throw new Error(`ID de inspecionável inválido: "${id}" (use <cenario>.<local>.<objeto>)`);
    }
    if (!isInspectableId(id)) {
      throw new Error(`Inspecionável "${id}" não tem conteúdo em src/data/inspectables.ts`);
    }
    if (this.entities.has(id)) {
      throw new Error(`ID de inspecionável duplicado no cenário: "${id}"`);
    }
    const entity: InspectableEntity = { id, bounds, content: getInspectableContent(id) };
    this.entities.set(id, entity);
    return entity;
  }

  has(id: InspectableId): boolean {
    return this.entities.has(id);
  }

  get(id: InspectableId): InspectableEntity {
    const entity = this.entities.get(id);
    if (!entity) throw new Error(`Inspecionável "${id}" não está no cenário atual`);
    return entity;
  }

  all(): IterableIterator<InspectableEntity> {
    return this.entities.values();
  }

  get size(): number {
    return this.entities.size;
  }
}
