import React, { useEffect, useRef } from 'react';
import { renderPFDToContext } from '../../PFD.js';

export default function PFD({ data = {}, live = false }) {
  const canvasRef = useRef(null);
  const latestData = useRef(data);
  latestData.current = data;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let frame = 0;
    const draw = () => {
      renderPFDToContext(ctx, latestData.current);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="airbus-pfd">
      <canvas
        ref={canvasRef}
        width={840}
        height={1040}
        role="img"
        aria-label="A320 Primary Flight Display using PTFS telemetry"
      />
      <div className="pfd-data-note">
        {live ? 'LIVE PTFS DATA' : 'STANDBY'} · Pitch/roll and vertical speed are not currently provided by OCR.
      </div>
    </div>
  );
}
