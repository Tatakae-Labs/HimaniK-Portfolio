import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Signature } from './ui/Signature';

export default function SignatureLoader({
  name = 'Himani Khandagale',
  subtitle = 'Production Designer & Architect',
}) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 1850);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#0A0A0A] p-6"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          role="status"
          aria-label={`Loading ${name}`}
        >
          <div className="flex max-w-[92vw] flex-col items-center text-center">
            <Signature
              text={name}
              color="#FFFFFF"
              fontSize={40}
              duration={1.15}
              showFlourish={false}
            />
            {subtitle && (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55, duration: 0.5 }}
                className="-mt-2 font-display text-[10px] uppercase tracking-[0.26em] text-[#888888]"
              >
                {subtitle}
              </motion.p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setVisible(false)}
            className="absolute bottom-7 right-7 border border-[#2A2A2A] px-4 py-1.5 font-display text-[11px] uppercase tracking-[0.18em] text-[#A3A3A3] transition-colors hover:border-white hover:text-white"
          >
            Enter
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
