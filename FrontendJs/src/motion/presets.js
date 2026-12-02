// Shared motion presets (DRY, tactile easing, and reduced-motion friendly)
export const STUDIO_EASE = [0.22, 1, 0.36, 1];

export const fadeSlideUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.32, ease: STUDIO_EASE }
};

export const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.06
    }
  }
};

export const staggerItem = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: STUDIO_EASE }
  }
};

export const tactileTap = {
  whileTap: { scale: 0.985 },
  transition: { duration: 0.12, ease: STUDIO_EASE }
};
