"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import Image from "next/image";
import { WELCOME_VIDEO_SRC } from "@/data/content";

/**
 * Video thumbnail with a play button. The modal closes with the close button, the Escape key
 * or a click outside (all handled by Radix Dialog), and focus returns to the play button.
 */
export function VideoModal() {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="group relative block aspect-[678/296] w-full overflow-hidden rounded-[10px] bg-[#ffe0e0] text-left max-sm:aspect-[16/10]">
        <Image
          src="/images/welcome-video.webp"
          alt=""
          fill
          sizes="(min-width: 1440px) 678px, (min-width: 1024px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <span className="sr-only">Play video: a tour of Jumeirah American Clinic</span>
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white transition-transform duration-300 ease-out group-hover:scale-110"
        >
          <span className="absolute inset-[7px] rounded-full bg-white/20 backdrop-blur-sm" />
          <span className="absolute inset-0 animate-ping rounded-full border border-white/60 [animation-duration:2.4s]" />
          <svg viewBox="0 0 24 24" className="relative ml-0.5 size-5 fill-white">
            <path d="M8 5.5v13l10.5-6.5z" />
          </svg>
        </span>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="overlay-fade fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm" />
        <Dialog.Content className="modal-pop fixed left-1/2 top-1/2 z-[100] w-[min(92vw,960px)] -translate-x-1/2 -translate-y-1/2">
          <Dialog.Title className="sr-only">Welcome to Jumeirah American Clinic</Dialog.Title>
          <Dialog.Description className="sr-only">
            Placeholder video. Press Escape or the close button to return to the page.
          </Dialog.Description>
          <div className="overflow-hidden rounded-xl bg-black shadow-2xl">
            <video
              src={WELCOME_VIDEO_SRC}
              poster="/images/welcome-video.webp"
              controls
              autoPlay
              playsInline
              preload="none"
              className="aspect-video w-full"
            >
              Your browser does not support embedded video.
            </video>
          </div>
          <Dialog.Close
            aria-label="Close video"
            className="absolute -top-14 right-0 grid size-11 place-items-center rounded-full bg-white text-black transition-transform hover:scale-105"
          >
            <X aria-hidden="true" className="size-5" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
