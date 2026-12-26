import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { parse as opentypeParse } from 'opentype.js';

export function Signature({
  text = 'Himani Khandagale',
  color = '#FFFFFF',
  fontSize = 42,
  duration = 1.25,
  delay = 0.05,
  showFlourish = false,
  className = '',
  fontUrl,
}) {
  const [paths, setPaths] = useState([]);
  const [width, setWidth] = useState(440);
  const [failed, setFailed] = useState(false);

  const height = fontSize * 2.4;
  const horizontalPadding = fontSize * 0.35;
  const baseline = fontSize * 1.45;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        let font = null;
        const fontPaths = fontUrl
          ? [fontUrl]
          : ['/LastoriaBoldRegular.otf', './LastoriaBoldRegular.otf'];

        for (const p of fontPaths) {
          try {
            const res = await fetch(p);
            if (!res.ok) continue;
            const buf = await res.arrayBuffer();
            font = opentypeParse(buf);
            if (font) break;
          } catch {
            // try next path
          }
        }

        if (!font) throw new Error('Signature font could not be loaded');

        let x = horizontalPadding;
        const newPaths = [];

        for (const char of text) {
          const glyph = font.charToGlyph(char);
          const path = glyph.getPath(x, baseline, fontSize);
          const d = path.toPathData(3);
          if (d) newPaths.push(d);
          const advanceWidth = glyph.advanceWidth ?? font.unitsPerEm;
          x += advanceWidth * (fontSize / font.unitsPerEm);
        }

        if (!cancelled) {
          setPaths(newPaths);
          setWidth(Math.max(240, x + horizontalPadding));
          setFailed(false);
        }
      } catch (error) {
        console.error('Signature font load error:', error);
        if (!cancelled) {
          setPaths([]);
          setFailed(true);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [text, fontSize, baseline, horizontalPadding, fontUrl]);

  if (failed) {
    return (
      <motion.span
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className={`font-display tracking-tight ${className}`}
        style={{ fontSize: `${fontSize}px`, color }}
      >
        {text}
      </motion.span>
    );
  }

  if (paths.length === 0) {
    return <div style={{ height: `${height}px` }} aria-hidden="true" />;
  }

  const nonSpaceCount = Math.max(1, paths.length);
  const step = duration / nonSpaceCount;
  const strokeDur = Math.max(0.16, step * 1.15);
  const flourishDelay = delay + nonSpaceCount * step + 0.08;
  const flourishY = baseline + fontSize * 0.32;
  const flourishPath = `M ${horizontalPadding} ${flourishY} Q ${width * 0.48} ${
    flourishY - fontSize * 0.14
  } ${width - horizontalPadding} ${flourishY - fontSize * 0.02}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      className={`h-auto max-w-full select-none overflow-visible ${className}`}
      style={{ transform: 'rotate(-1.8deg)' }}
    >
      {paths.map((d, i) => {
        const charDelay = delay + i * step;
        return (
          <motion.path
            key={`char-${i}`}
            d={d}
            stroke={color}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={color}
            initial={{ pathLength: 0, opacity: 0, fillOpacity: 0 }}
            animate={{ pathLength: 1, opacity: 1, fillOpacity: 1 }}
            transition={{
              pathLength: {
                delay: charDelay,
                duration: strokeDur,
                ease: 'easeInOut',
              },
              opacity: {
                delay: charDelay,
                duration: 0.02,
              },
              fillOpacity: {
                delay: charDelay + strokeDur * 0.72,
                duration: 0.18,
                ease: 'easeOut',
              },
            }}
          />
        );
      })}

      {showFlourish && (
        <motion.path
          d={flourishPath}
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.85 }}
          transition={{
            pathLength: {
              delay: flourishDelay,
              duration: 0.45,
              ease: [0.22, 1, 0.36, 1],
            },
            opacity: {
              delay: flourishDelay,
              duration: 0.05,
            },
          }}
        />
      )}
    </svg>
  );
}
