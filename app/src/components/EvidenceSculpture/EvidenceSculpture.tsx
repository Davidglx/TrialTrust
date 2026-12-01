import type { Point3 } from '../../types/geometry';
import { EvidenceHelpers } from '../../helpers/evidence-helpers';
import { SculptureRoot } from './EvidenceSculpture.styles';
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import type { PointerEvent } from 'react';
export function EvidenceSculpture() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const reduce = useReducedMotion();
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    let frame = 0;
    let visible = true;
    let width = 280;
    let height = 280;
    let angleX = 0.5;
    let angleY = 0;
    let last = 0;
    const observer = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const ratio = Math.min(window.devicePixelRatio, 2);
      element.width = width * ratio;
      element.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (reduce) {
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(render);
      }
    });
    observer.observe(element);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    intersection.observe(element);
    function render(time: number) {
      frame = window.requestAnimationFrame(render);
      if (!visible || document.hidden || time - last < 30) return;
      last = time;
      angleX += (0.65 + pointer.current.y * 0.5 - angleX) * 0.035;
      angleY += (pointer.current.x * 0.6 - angleY) * 0.035;
      const rotation = reduce ? 0.2 : time * 0.00012;
      const project = (point: Point3) =>
        EvidenceHelpers.projectSculpturePoint(point, {
          width,
          height,
          rotation,
          angleX,
          angleY,
        });
      context!.clearRect(0, 0, width, height);
      context!.lineWidth = 0.7;
      for (let strand = 0; strand < 20; strand++) {
        context!.beginPath();
        const v = (strand / 20) * Math.PI * 2;
        for (let sample = 0; sample <= 220; sample++) {
          const point = project(EvidenceHelpers.getKnotPoint((sample / 220) * Math.PI * 2, v));
          if (sample === 0) context!.moveTo(point.x, point.y);
          else context!.lineTo(point.x, point.y);
        }
        context!.strokeStyle = strand % 5 === 0 ? 'rgba(255,218,36,.95)' : 'rgba(40,45,52,.35)';
        context!.stroke();
      }
      for (let ring = 0; ring < 60; ring++) {
        context!.beginPath();
        const t = (ring / 60) * Math.PI * 2;
        for (let sample = 0; sample <= 20; sample++) {
          const point = project(EvidenceHelpers.getKnotPoint(t, (sample / 20) * Math.PI * 2));
          if (sample === 0) context!.moveTo(point.x, point.y);
          else context!.lineTo(point.x, point.y);
        }
        context!.strokeStyle = 'rgba(60,65,73,.16)';
        context!.stroke();
      }
      if (reduce) window.cancelAnimationFrame(frame);
    }
    frame = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      intersection.disconnect();
    };
  }, [reduce]);
  function move(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: (event.clientX - bounds.left) / bounds.width - 0.5,
      y: (event.clientY - bounds.top) / bounds.height - 0.5,
    };
  }
  return (
    <SculptureRoot
      className="evidence-sculpture"
      onPointerMove={move}
      onPointerLeave={() => {
        pointer.current = { x: 0, y: 0 };
      }}
    >
      <canvas
        ref={canvas}
        role="img"
        aria-label="A rotating wire sculpture representing a connected chain of evidence"
      />
    </SculptureRoot>
  );
}
