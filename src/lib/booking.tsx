import { createContext, useContext, useState, type ReactNode } from "react";
import { BookingDialog } from "@/components/site/BookingDialog";

const Ctx = createContext<{ openBooking: (courseId?: string, offerId?: string) => void }>({ openBooking: () => {} });

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; courseId?: string; offerId?: string }>({ open: false });
  return (
    <Ctx.Provider value={{ openBooking: (courseId, offerId) => setState({ open: true, ...(courseId ? { courseId } : {}), ...(offerId ? { offerId } : {}) }) }}>
      {children}
      <BookingDialog
        open={state.open}
        onOpenChange={(o) => setState((s) => ({ ...s, open: o }))}
        {...(state.courseId ? { initialCourseId: state.courseId } : {})}
        {...(state.offerId ? { initialOfferId: state.offerId } : {})}
      />
    </Ctx.Provider>
  );
}
export const useBooking = () => useContext(Ctx);
