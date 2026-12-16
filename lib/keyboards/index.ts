// [!IMPORTANT] Human review needed — AI-generated, unreviewed. See AI_POLICY.md.
// The boards the on-screen keyboard can show, as one `Board` shape. Each board
// file types its data by its OWN key ids (BoardData<CorneKeyId>, …); here they
// widen to the shared `KeyId` union, behind a runtime check, so the engine and
// widget handle either board without casts and a foreign id is simply "no key".

import { CORNE, type CorneKeyId } from "@/lib/keyboards/corne"
import {
  type Binding,
  type BoardData,
  type BoardId,
  type BoardKey,
  type LayerId,
  type LayerKey,
  makeKeyForCode,
  NONE,
  type TrackballSpot,
} from "@/lib/keyboards/shared"
import { TORABO_TSUKI, type TsukiKeyId } from "@/lib/keyboards/torabo-tsuki"

export type KeyId = CorneKeyId | TsukiKeyId

export type Board = {
  readonly id: BoardId
  readonly keys: readonly BoardKey<KeyId>[]
  readonly layers: readonly LayerId[]
  readonly halfWidthU: number
  readonly halfHeightU: number
  readonly spanU: number
  readonly rightHalfOffsetU: number
  readonly firstKey: KeyId
  readonly trackball: TrackballSpot | null
  // Corne v4's extension keys (the "+4 ext" toggle only exists when true).
  readonly hasExt: boolean
  keyById: (id: KeyId) => BoardKey<KeyId> | undefined
  // NONE for an id that is not on this board.
  bindingAt: (layer: LayerId, id: KeyId) => Binding
  resolveLayer: (held: readonly LayerKey[], locked: LayerId | null) => LayerId
  keyForCode: (code: string, qwertyMapping: boolean) => KeyId | null
}

function toBoard<K extends KeyId>(data: BoardData<K>): Board {
  const byId = new Map<KeyId, BoardKey<K>>(data.keys.map((k) => [k.id, k]))
  return {
    bindingAt: (layer, id) => {
      const key = byId.get(id)
      return key === undefined ? NONE : data.bindingAt(layer, key.id)
    },
    firstKey: data.firstKey,
    halfHeightU: data.halfHeightU,
    halfWidthU: data.halfWidthU,
    hasExt: data.keys.some((key) => key.ext),
    id: data.id,
    keyById: (id) => byId.get(id),
    keyForCode: makeKeyForCode(data),
    keys: data.keys,
    layers: data.layers,
    resolveLayer: data.resolveLayer,
    rightHalfOffsetU: data.rightHalfOffsetU,
    spanU: data.spanU,
    trackball: data.trackball,
  }
}

export const BOARDS = {
  corne: toBoard(CORNE),
  "torabo-tsuki": toBoard(TORABO_TSUKI),
} as const satisfies Record<BoardId, Board>
