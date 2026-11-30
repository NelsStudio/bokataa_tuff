import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UiState {
  waitlistOpen: boolean;
  waitlistCountry: string | null;
  quickViewId: string | null;
  conciergeOpen: boolean;
  wishlist: string[];
  wishlistOpen: boolean;
  restockAlerts: string[];
  deliverCity: string;
  cartPromo: string | null;
  openWaitlist: () => void;
  openWaitlistCountry: (code: string) => void;
  setWaitlistCountry: (code: string) => void;
  closeWaitlist: () => void;
  setQuickView: (id: string | null) => void;
  setConciergeOpen: (open: boolean) => void;
  toggleWishlist: (id: string) => void;
  toggleRestockAlert: (id: string) => void;
  setWishlistOpen: (open: boolean) => void;
  setDeliverCity: (city: string) => void;
  setCartPromo: (code: string | null) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      waitlistOpen: false,
      waitlistCountry: null,
      quickViewId: null,
      conciergeOpen: false,
      wishlist: [],
      wishlistOpen: false,
      restockAlerts: [],
      deliverCity: 'Lahore',
      cartPromo: null,
      openWaitlist: () => set({ waitlistOpen: true }),
      openWaitlistCountry: (code) => set({ waitlistOpen: true, waitlistCountry: code }),
      setWaitlistCountry: (code) => set({ waitlistCountry: code }),
      closeWaitlist: () => set({ waitlistOpen: false }),
      setQuickView: (quickViewId) => set({ quickViewId }),
      setConciergeOpen: (conciergeOpen) => set({ conciergeOpen }),
      toggleWishlist: (id) =>
        set((s) => ({
          wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id],
        })),
      toggleRestockAlert: (id) =>
        set((s) => ({
          restockAlerts: s.restockAlerts.includes(id)
            ? s.restockAlerts.filter((x) => x !== id)
            : [...s.restockAlerts, id],
        })),
      setWishlistOpen: (wishlistOpen) => set({ wishlistOpen }),
      setDeliverCity: (deliverCity) => set({ deliverCity }),
      setCartPromo: (cartPromo) => set({ cartPromo }),
    }),
    {
      name: 'bokataa-ui-v1',
      partialize: (state) =>
        ({
          wishlist: state.wishlist,
          restockAlerts: state.restockAlerts,
          deliverCity: state.deliverCity,
          cartPromo: state.cartPromo,
        }) as unknown as UiState,
    },
  ),
);
