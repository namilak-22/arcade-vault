"use client";

import { type PointerEvent, useEffect, useEffectEvent, useRef } from "react";
import type { TouchButton } from "@/lib/engines/types";

const REPEAT_DELAY = 170; // ms hasta la primera repetición
const REPEAT_EVERY = 50; // ms entre las siguientes

const SIDES = ["left", "right"] as const;

// Un dedo sobre un botón.
type Hold = {
  code: string;
  element: HTMLElement;
  timer?: ReturnType<typeof setTimeout>;
};

export default function TouchControls({
  buttons,
  active,
  onPress,
  onRelease,
}: {
  buttons: TouchButton[];
  active: boolean; // false en pausa o con el modal abierto
  onPress: (code: string, repeat?: boolean) => void;
  onRelease: (code: string) => void;
}) {
  const holds = useRef(new Map<number, Hold>()); // por pointerId

  const isHeld = (code: string) =>
    [...holds.current.values()].some((hold) => hold.code === code);

  function release(pointerId: number) {
    const hold = holds.current.get(pointerId);
    if (!hold) return;
    clearTimeout(hold.timer);
    holds.current.delete(pointerId);
    // Otro dedo puede seguir sobre el mismo botón.
    if (isHeld(hold.code)) return;
    delete hold.element.dataset.pressed;
    onRelease(hold.code);
  }

  function press(e: PointerEvent<HTMLButtonElement>, button: TouchButton) {
    // Sin foco ni eventos de ratón emulados.
    e.preventDefault();
    if (!active || e.button !== 0) return;
    const { code } = button;
    const hold: Hold = { code, element: e.currentTarget };
    const first = !isHeld(code);
    holds.current.set(e.pointerId, hold);
    // El dedo puede salirse del botón sin soltarlo.
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!first) return;
    hold.element.dataset.pressed = "";
    onPress(code);
    if (!button.repeat) return;
    hold.timer = setTimeout(() => {
      onPress(code, true);
      hold.timer = setInterval(() => onPress(code, true), REPEAT_EVERY);
    }, REPEAT_DELAY);
  }

  const releaseAll = useEffectEvent(() => {
    for (const pointerId of [...holds.current.keys()]) release(pointerId);
  });

  // Al pausar, al abrir el modal y al salir de la ruta no queda nada pulsado.
  useEffect(() => {
    if (!active) releaseAll();
    return () => releaseAll();
  }, [active]);

  return (
    <div className="touch-controls" onContextMenu={(e) => e.preventDefault()}>
      {SIDES.map((side) => (
        <div key={side} className={`touch-cluster ${side}`}>
          {buttons
            .filter((button) => button.side === side)
            .map((button) => (
              <button
                key={button.code}
                type="button"
                className="touch-btn"
                // Con teclado se juega con las teclas, no con estos botones.
                tabIndex={-1}
                onPointerDown={(e) => press(e, button)}
                onPointerUp={(e) => release(e.pointerId)}
                onPointerCancel={(e) => release(e.pointerId)}
                onLostPointerCapture={(e) => release(e.pointerId)}
              >
                {/* U+FE0E: sin él, iOS dibuja ◀ y ▶ como emoji. */}
                {button.label + "\uFE0E"}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
