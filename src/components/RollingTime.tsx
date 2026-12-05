import { AnimatePresence, motion } from 'motion/react';

interface RollingTimeProps {
  value: string;
  className?: string;
  digitClassName?: string;
}

export function RollingTime({ value, className = '', digitClassName = '' }: RollingTimeProps) {
  const chars = value.split('');

  return (
    <span
      className={`inline-flex items-baseline tabular-nums select-none ${className}`}
      aria-label={value}
    >
      {chars.map((char, index) => {
        const isSeparator = char === ':' || char === '.' || char === ' ';
        if (isSeparator) {
          return (
            <span
              key={`sep-${index}`}
              className={`inline-block text-center opacity-70 ${digitClassName}`}
              style={{ width: char === ' ' ? '0.35em' : '0.38em' }}
              aria-hidden="true"
            >
              {char}
            </span>
          );
        }

        const isLetter = /[A-Za-z]/.test(char);

        return (
          <span
            key={`slot-${index}`}
            className={`relative inline-flex justify-center overflow-hidden ${isLetter ? 'px-[0.04em]' : ''}`}
            style={{
              width: isLetter ? 'auto' : '0.64em',
              minWidth: isLetter ? '0.68em' : undefined,
              height: '1.22em',
              lineHeight: '1.22em',
            }}
            aria-hidden="true"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${index}-${char}`}
                initial={{ y: '48%', opacity: 0, filter: 'blur(3px)' }}
                animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                exit={{ y: '-48%', opacity: 0, filter: 'blur(3px)' }}
                transition={{
                  type: 'spring',
                  stiffness: 380,
                  damping: 28,
                  mass: 0.7,
                }}
                className={`inline-block ${digitClassName}`}
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
