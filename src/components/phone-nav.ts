import { createContext, useContext, useEffect } from 'react'

/** AppShell beradi: sahifa telefondagi pastki menyuni vaqtincha yashira oladi. */
export const PhoneNavContext = createContext<(hidden: boolean) => void>(() => {})

/** `hidden` rost boʻlsa telefonda pastki menyu koʻrinmaydi; sahifadan chiqilganda qaytadi. */
export function useHidePhoneNav(hidden: boolean) {
  const setHidden = useContext(PhoneNavContext)
  useEffect(() => {
    setHidden(hidden)
    return () => setHidden(false)
  }, [hidden, setHidden])
}
