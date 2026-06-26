"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { create } from "zustand";

import { cn } from "@/lib/utils";

type ToastKind = "success" | "info" | "error";

type ToastMessage = {
  id: string;
  title: string;
  description?: string;
  kind: ToastKind;
};

type ToastStore = {
  messages: ToastMessage[];
  push: (message: Omit<ToastMessage, "id">) => void;
  remove: (id: string) => void;
};

export const useToast = create<ToastStore>((set, get) => ({
  messages: [],
  push: (message) => {
    const id = crypto.randomUUID();
    set((state) => ({
      messages: [...state.messages, { ...message, id }]
    }));
    window.setTimeout(() => get().remove(id), 4200);
  },
  remove: (id) =>
    set((state) => ({
      messages: state.messages.filter((message) => message.id !== id)
    }))
}));

const iconByKind = {
  success: CheckCircle2,
  info: Info,
  error: XCircle
};

export function Toaster() {
  const messages = useToast((state) => state.messages);

  return (
    <div className="fixed right-4 top-20 z-[60] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-3">
      <AnimatePresence initial={false}>
        {messages.map((message) => {
          const Icon = iconByKind[message.kind];
          return (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              className={cn(
                "glass-panel rounded-lg p-4",
                message.kind === "error" && "border-rose-400/35",
                message.kind === "success" && "border-emerald-300/30"
              )}
            >
              <div className="flex gap-3">
                <Icon className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <p className="text-sm font-medium">{message.title}</p>
                  {message.description ? (
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      {message.description}
                    </p>
                  ) : null}
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
