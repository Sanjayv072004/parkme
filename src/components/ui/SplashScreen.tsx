"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import ShinyText from "@/components/ui/ShinyText";

export function SplashScreen() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem("parkmee-splash-seen");
    if (!seen) {
      setVisible(true);
      const timer = setTimeout(() => {
        sessionStorage.setItem("parkmee-splash-seen", "1");
        setVisible(false);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0 : 0.35 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-canvas/65 backdrop-blur-md"
          aria-label="ParkMee"
        >
          <motion.div
            initial={prefersReduced ? {} : { scale: 0.94, opacity: 0 }}
            animate={prefersReduced ? {} : { scale: 1, opacity: 1 }}
            transition={{ duration: prefersReduced ? 0 : 0.4 }}
            className="flex flex-col items-center gap-4"
          >
            {/* Geometric P-bay logo mark */}
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E85D2A] text-white shadow-lg">
              <svg
                width="34"
                height="34"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M9 26V6H17.5C21.09 6 24 8.91 24 12.5C24 16.09 21.09 19 17.5 19H13.5V26H9ZM13.5 15H17.2C18.75 15 20 13.88 20 12.5C20 11.12 18.75 10 17.2 10H13.5V15Z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <span className="text-2xl font-bold tracking-tight">
              <ShinyText
                text="ParkMee"
                color="#E85D2A"
                shineColor="#ffffff"
                speed={1.8}
                shineWidth={45}
                softness={0.8}
                glow={0.2}
              />
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
