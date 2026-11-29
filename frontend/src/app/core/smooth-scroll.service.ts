import { Injectable, OnDestroy } from '@angular/core';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

@Injectable({ providedIn: 'root' })
export class SmoothScrollService implements OnDestroy {
  private lenis: Lenis | null = null;
  private rafCallback: ((time: number) => void) | null = null;

  syncForRoute(url: string): void {
    const path = url.split('?')[0].split('#')[0] || '/';
    const isEditorialPublic = path === '/' || path === '/menu' || path === '/story';

    if (isEditorialPublic) {
      this.init();
    } else {
      this.destroy();
    }
  }

  init(): void {
    if (typeof window === 'undefined' || this.lenis) return;
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    this.lenis = new Lenis({
      lerp: 0.14,
      wheelMultiplier: 1,
      touchMultiplier: 1.25,
      smoothWheel: true,
      autoRaf: false,
      prevent: node => {
        if (!node) return false;
        return Boolean(node.closest('dialog[open], .cart-drawer-panel, .table-wrap'));
      }
    });

    this.lenis.on('scroll', ScrollTrigger.update);

    this.rafCallback = (time: number) => {
      this.lenis?.raf(time * 1000);
    };

    gsap.ticker.add(this.rafCallback);
    gsap.ticker.lagSmoothing(0);
  }

  scrollToTop(): void {
    if (this.lenis) {
      this.lenis.scrollTo(0, { immediate: true });
    } else if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }

  ngOnDestroy(): void {
    this.destroy();
  }

  destroy(): void {
    if (this.rafCallback) {
      gsap.ticker.remove(this.rafCallback);
      this.rafCallback = null;
    }
    if (this.lenis) {
      this.lenis.destroy();
      this.lenis = null;
    }
  }
}
