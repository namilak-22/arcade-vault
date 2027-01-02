"use client";

import {
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
} from "react";
import type { TouchControls as Controls } from "@/lib/engines/types";

const REPEAT_DELAY = 170; // ms hasta la primera repetición
const REPEAT_EVERY = 50; // ms entre las siguientes

const DEAD_ZONE = 0.14; // radio central de la cruceta que no pulsa nada, sobre su ancho
const DIAGONAL = Math.tan(Math.PI / 8); // 22,5°: desde aquí entra el segundo eje

const DIRECTIONS = [
  { id: "up", arrow: "▲", name: "Arriba" },
  { id: "left", arrow: "◀", name: "Izquierda" },
  { id: "right", arrow: "▶", name: "Derecha" },
  { id: "down", arrow: "▼", name: "Abajo" },
] as const;

type Direction = (typeof DIRECTIONS)[number]["id"];

// Direcciones que marca el dedo según dónde está respecto al centro de la cruceta.
function directionsAt(
  pad: DOMRect,
  x: number,
  y: number,
  diagonals: boolean,
): Direction[] {
  const dx = x - (pad.left + pad.width / 2);
  const dy = y - (pad.top + pad.height / 2);
  if (Math.hypot(dx, dy) < pad.width * DEAD_ZONE) return [];
  const horizontal = dx > 0 ? "right" : "left";
  const vertical = dy > 0 ? "down" : "up";
  const [major, minor]: Direction[] =
    Math.abs(dx) > Math.abs(dy)
      ? [horizontal, vertical]
      : [vertical, horizontal];
  const ratio =
    Math.min(Math.abs(dx), Math.abs(dy)) / Math.max(Math.abs(dx), Math.abs(dy));
  return diagonals && ratio > DIAGONAL ? [major, minor] : [major];
}

// iOS amplía al tocar dos veces y selecciona al mantener, y solo lo evita cancelar
// touchstart. El onTouchStart de React es pasivo y no puede: va con addEventListener.
// Cancelarlo anula el click, así que solo va en lo que usa eventos de puntero.
function useBlockGestures(ref: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    const block = (e: TouchEvent) => e.preventDefault();
    element.addEventListener("touchstart", block, { passive: false });
    return () => element.removeEventListener("touchstart", block);
  }, [ref, enabled]);
}

// Lo que pulsa un dedo.
type Hold = {
  codes: string[];
  pad: boolean; // empezó en la cruceta: puede cambiar de dirección sin levantarse
  timer?: ReturnType<typeof setTimeout>;
};

export default function TouchControls({
  controls,
  skins,
  skin,
  active,
  onPress,
  onRelease,
  onSkin,
}: {
  controls: Controls;
  skins?: { id: string; name: string }[];
  skin?: string; // id de la activa
  active: boolean; // false en pausa o con el modal abierto
  onPress: (code: string, repeat?: boolean) => void;
  onRelease: (code: string) => void;
  onSkin: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  // Las skins quedan fuera: se eligen con click.
  useBlockGestures(pad);
  useBlockGestures(actions);
  const holds = useRef(new Map<number, Hold>()); // por pointerId

  const isHeld = (code: string) =>
    [...holds.current.values()].some((hold) => hold.codes.includes(code));

  // Enciende en pantalla lo que esté pulsado.
  function paint() {
    for (const element of root.current?.querySelectorAll<HTMLElement>(
      "[data-code]",
    ) ?? [])
      element.toggleAttribute("data-pressed", isHeld(element.dataset.code!));
  }

  // Cambia lo que pulsa un dedo. Lo que otro dedo mantiene no se suelta ni se repite.
  function setCodes(hold: Hold, codes: string[]) {
    const added = codes.filter((code) => !isHeld(code));
    const removed = hold.codes.filter((code) => !codes.includes(code));
    const changed = removed.length > 0 || codes.length !== hold.codes.length;
    hold.codes = codes;
    for (const code of removed) if (!isHeld(code)) onRelease(code);
    for (const code of added) onPress(code);
    if (!changed) return;
    paint();

    if (!hold.pad || !controls.repeat) return;
    clearTimeout(hold.timer);
    if (!codes.length) return;
    const repeat = () => hold.codes.forEach((code) => onPress(code, true));
    hold.timer = setTimeout(() => {
      repeat();
      hold.timer = setInterval(repeat, REPEAT_EVERY);
    }, REPEAT_DELAY);
  }

  function release(pointerId: number) {
    const hold = holds.current.get(pointerId);
    if (!hold) return;
    setCodes(hold, []);
    clearTimeout(hold.timer);
    holds.current.delete(pointerId);
  }

  function down(e: PointerEvent<HTMLElement>, pad: boolean, codes: string[]) {
    // Sin foco ni eventos de ratón emulados.
    e.preventDefault();
    if (!active || e.button !== 0) return;
    // El dedo puede salirse del control sin soltarlo.
    e.currentTarget.setPointerCapture(e.pointerId);
    const hold: Hold = { codes: [], pad };
    holds.current.set(e.pointerId, hold);
    setCodes(hold, codes);
  }

  function padCodes(e: PointerEvent<HTMLElement>) {
    return directionsAt(
      e.currentTarget.getBoundingClientRect(),
      e.clientX,
      e.clientY,
      controls.diagonals ?? false,
    ).flatMap((direction) => controls.dpad[direction] ?? []);
  }

  function slide(e: PointerEvent<HTMLElement>) {
    const hold = holds.current.get(e.pointerId);
    if (hold) setCodes(hold, padCodes(e));
  }

  const releaseAll = useEffectEvent(() => {
    for (const pointerId of [...holds.current.keys()]) release(pointerId);
  });

  // Al pausar, al abrir el modal y al salir de la ruta no queda nada pulsado.
  useEffect(() => {
    if (!active) releaseAll();
    return () => releaseAll();
  }, [active]);

  const lift = {
    onPointerUp: (e: PointerEvent) => release(e.pointerId),
    onPointerCancel: (e: PointerEvent) => release(e.pointerId),
    onLostPointerCapture: (e: PointerEvent) => release(e.pointerId),
  };

  return (
    <div
      ref={root}
      className="touch-controls"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        ref={pad}
        className="dpad"
        role="group"
        aria-label="Direcciones"
        onPointerDown={(e) => down(e, true, padCodes(e))}
        onPointerMove={slide}
        {...lift}
      >
        {DIRECTIONS.map(({ id, arrow, name }) => (
          <span
            key={id}
            className={`dpad-arm ${id}`}
            role="img"
            aria-label={name}
            data-off={controls.dpad[id] ? undefined : true}
            data-code={controls.dpad[id]}
          >
            {/* U+FE0E: sin él, iOS dibuja ◀ y ▶ como emoji. */}
            {arrow + "\uFE0E"}
          </span>
        ))}
        <span className="dpad-hub" aria-hidden="true" />
      </div>

      <div ref={actions} className="touch-actions">
        {(["b", "a"] as const).map((id) => {
          const action = controls[id];
          return (
            <div key={id} className={`touch-action ${id}`}>
              <button
                type="button"
                className="touch-btn"
                // Con teclado se juega con las teclas, no con estos botones.
                tabIndex={-1}
                disabled={!action}
                aria-label={
                  action?.label ?? `Botón ${id.toUpperCase()} sin uso`
                }
                data-code={action?.code}
                onPointerDown={(e) => action && down(e, false, [action.code])}
                {...lift}
              >
                {id.toUpperCase()}
              </button>
              <span className="touch-label" aria-hidden="true">
                {action?.label ?? "—"}
              </span>
            </div>
          );
        })}
      </div>

      {skins && (
        <div className="touch-skins" role="group" aria-label="Skin">
          {skins.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === skin}
              onClick={(e) => {
                e.currentTarget.blur();
                onSkin(id);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// En táctil, tocar el juego no hace nada: sin esto, el navegador emula el ratón
// y el motor lo tomaría por un clic. Siempre envuelve al juego, para que
// activarlo no vuelva a crear el canvas.
export function TouchGuard({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  const block = (e: { preventDefault: () => void }) => {
    if (enabled) e.preventDefault();
  };
  const ref = useRef<HTMLDivElement>(null);
  useBlockGestures(ref, enabled);
  return (
    <div
      ref={ref}
      className={enabled ? "touch-guard" : undefined}
      onPointerDown={(e) => e.pointerType !== "mouse" && block(e)}
      onTouchEnd={block}
      onContextMenu={block}
    >
      {children}
    </div>
  );
}
