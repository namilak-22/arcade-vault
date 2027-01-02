"use client";

import {
  type PointerEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
} from "react";
import type {
  TouchButton,
  TouchControls as Controls,
} from "@/lib/engines/types";

const REPEAT_DELAY = 170; // ms hasta la primera repetición
const REPEAT_EVERY = 50; // ms entre las siguientes

const TAP_SLOP = 10; // px que puede moverse un dedo y seguir siendo un toque
const SWIPE_STEP = 24; // px de recorrido que envían un giro

const SIDES = ["left", "right"] as const;

// Posición horizontal del dedo en coordenadas del canvas.
function canvasX(canvas: HTMLCanvasElement, clientX: number) {
  // Escala y franja lateral de object-fit: contain.
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(
    rect.width / canvas.width,
    rect.height / canvas.height,
  );
  if (!scale) return null;
  const offset = (rect.width - canvas.width * scale) / 2;
  return (clientX - rect.left - offset) / scale;
}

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

// El juego y la franja de debajo, donde se arrastra o se desliza sin tapar la pantalla.
// Siempre envuelve al juego, para que activarlo no vuelva a crear el canvas.
export function TouchZone({
  controls,
  active,
  onPress,
  onRelease,
  onAim,
  children,
}: {
  controls: Exclude<Controls, { type: "buttons" }> | null; // null: no hace nada
  active: boolean; // false en pausa o con el modal abierto
  onPress: (code: string) => void;
  onRelease: (code: string) => void;
  onAim: (x: number) => void;
  children: ReactNode;
}) {
  // Por pointerId: dónde empezó cada dedo y si ya se ha movido.
  const fingers = useRef(
    new Map<number, { x: number; y: number; moved: boolean }>(),
  );

  useEffect(() => {
    const current = fingers.current;
    if (!active) current.clear();
    return () => current.clear();
  }, [active]);

  function send(code: string) {
    onPress(code);
    onRelease(code);
  }

  // Un giro por cada tramo de SWIPE_STEP, sin esperar a levantar el dedo.
  function swipe(
    e: PointerEvent<HTMLDivElement>,
    finger: { x: number; y: number },
    codes: Extract<Controls, { type: "swipe" }>["codes"],
  ) {
    const dx = e.clientX - finger.x;
    const dy = e.clientY - finger.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= SWIPE_STEP) return;
    // Manda el eje con más recorrido.
    if (Math.abs(dx) > Math.abs(dy)) send(dx > 0 ? codes.right : codes.left);
    else send(dy > 0 ? codes.down : codes.up);
    // La medida del siguiente giro empieza aquí.
    finger.x = e.clientX;
    finger.y = e.clientY;
  }

  function aim(e: PointerEvent<HTMLDivElement>) {
    const canvas = e.currentTarget.querySelector("canvas");
    const x = canvas && canvasX(canvas, e.clientX);
    if (x !== null) onAim(x);
  }

  function down(e: PointerEvent<HTMLDivElement>) {
    // El ratón ya lo atiende el motor.
    if (!controls || e.pointerType === "mouse") return;
    // Sin eventos de ratón emulados: el toque no puede contar dos veces.
    e.preventDefault();
    if (!active) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      moved: false,
    });
    if (controls.type === "drag") aim(e);
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const finger = fingers.current.get(e.pointerId);
    if (!finger || !controls) return;
    if (controls.type === "swipe") return swipe(e, finger, controls.codes);
    if (Math.hypot(e.clientX - finger.x, e.clientY - finger.y) > TAP_SLOP)
      finger.moved = true;
    aim(e);
  }

  function up(e: PointerEvent<HTMLDivElement>) {
    const finger = fingers.current.get(e.pointerId);
    if (!finger) return;
    fingers.current.delete(e.pointerId);
    if (!controls) return;
    // Un gesto muy rápido puede completar el recorrido al levantar el dedo.
    if (controls.type === "swipe") swipe(e, finger, controls.codes);
    else if (!finger.moved) send(controls.tap);
  }

  return (
    <div
      className={controls ? "touch-zone" : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={(e) => fingers.current.delete(e.pointerId)}
      // Algunos navegadores emulan el ratón al terminar el toque.
      onTouchEnd={(e) => controls && e.preventDefault()}
      onContextMenu={(e) => controls && e.preventDefault()}
    >
      {children}
      {controls && (
        <div className="touch-pad">
          {controls.type === "drag" ? "◀\uFE0E ARRASTRA ▶\uFE0E" : "DESLIZA"}
        </div>
      )}
    </div>
  );
}
