/** Versão somente-leitura profunda de um tipo. Render e UI só enxergam o estado assim. */
export type DeepReadonly<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends ReadonlyMap<infer K, infer V>
    ? ReadonlyMap<K, DeepReadonly<V>>
    : T extends ReadonlySet<infer S>
      ? ReadonlySet<DeepReadonly<S>>
      : T extends readonly (infer R)[]
        ? ReadonlyArray<DeepReadonly<R>>
        : T extends object
          ? { readonly [P in keyof T]: DeepReadonly<T[P]> }
          : T;
