import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  type HTMLMotionProps,
} from 'framer-motion';
import { NEO_EASE, NEO_SPRING } from './motionTokens';

export const NeoButtonMotion: React.FC<HTMLMotionProps<'button'>> = ({
  children,
  className = '',
  disabled,
  ...rest
}) => {
  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      transition={NEO_SPRING}
      disabled={disabled}
      className={className}
      {...rest}
    >
      {children}
    </motion.button>
  );
};

interface NeoCardMotionProps extends HTMLMotionProps<'div'> {
  interactive?: boolean;
  enterOnView?: boolean;
  hoverLift?: boolean;
  pressable?: boolean;
  delay?: number;
}

export const NeoCardMotion: React.FC<NeoCardMotionProps> = ({
  children,
  className = '',
  interactive = true,
  enterOnView = false,
  hoverLift = true,
  pressable = false,
  delay = 0,
  onClick,
  ...rest
}) => {
  const canHover = interactive && hoverLift;
  const canPress = interactive && (pressable || Boolean(onClick));

  return (
    <motion.div
      data-neo-motion="true"
      onClick={onClick}
      initial={enterOnView ? { opacity: 0, y: 16 } : undefined}
      whileInView={enterOnView ? { opacity: 1, y: 0 } : undefined}
      viewport={enterOnView ? { once: true, amount: 0.14 } : undefined}
      whileHover={canHover ? { y: -2 } : undefined}
      whileTap={canPress ? { scale: 0.99 } : undefined}
      transition={{ ...NEO_SPRING, delay }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

interface FloatingElementProps {
  amplitude?: number;
  duration?: number;
  delay?: number;
  rotate?: number;
  className?: string;
  children: React.ReactNode;
}

export const FloatingElement: React.FC<FloatingElementProps> = ({
  amplitude = 8,
  duration = 3.8,
  delay = 0,
  rotate = 0,
  className = '',
  children,
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      animate={
        shouldReduceMotion
          ? undefined
          : {
              y: [0, -amplitude, 0],
              rotate: [0, rotate, 0],
            }
      }
      transition={
        shouldReduceMotion
          ? undefined
          : {
              duration,
              delay,
              repeat: Infinity,
              repeatType: 'mirror',
              ease: 'easeInOut',
            }
      }
      whileHover={
        shouldReduceMotion
          ? undefined
          : {
              scale: 1.03,
              y: -amplitude - 3,
              transition: { type: 'spring', stiffness: 450, damping: 28 },
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface CountUpNumberProps {
  target: number;
  suffix?: string;
  className?: string;
}

export const CountUpNumber: React.FC<CountUpNumberProps> = ({
  target,
  suffix = '',
  className = '',
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.2 });
  const motionVal = useMotionValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    const controls = animate(motionVal, target, {
      duration: 0.9,
      ease: NEO_EASE,
      onUpdate: (latest) => {
        setDisplay(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [isInView, target, motionVal]);

  return (
    <span ref={ref} className={className}>
      {display}
      {suffix}
    </span>
  );
};

export const StampPop: React.FC<HTMLMotionProps<'span'>> = ({
  children,
  className = '',
  ...rest
}) => {
  return (
    <motion.span
      initial={{ scale: 1.35, rotate: -4, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={NEO_SPRING}
      className={`inline-block ${className}`}
      {...rest}
    >
      {children}
    </motion.span>
  );
};

export const StaggerContainer: React.FC<HTMLMotionProps<'div'>> = ({
  children,
  className = '',
  ...rest
}) => {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.08,
          },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<HTMLMotionProps<'div'>> = ({
  children,
  className = '',
  ...rest
}) => {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 24, scale: 0.97 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.36, ease: NEO_EASE },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
};

export const PageTransition: React.FC<HTMLMotionProps<'div'>> = ({
  children,
  className = '',
  ...rest
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: NEO_EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
};
