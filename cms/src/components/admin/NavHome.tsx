'use client'
import { usePathname } from 'next/navigation'

/** "Översikt", "Kundöversikt" and "Kampanjkalender" at the top of the sidebar, marked while open. */
export function NavHome() {
  const pathname = usePathname()
  const here = pathname === '/admin' || pathname === '/admin/'
  const customers = pathname?.startsWith('/admin/kundoversikt')
  const calendar = pathname?.startsWith('/admin/kampanjkalender')
  return (
    <>
      <a className="rd-nav-home" href="/admin" aria-current={here ? 'page' : undefined}>
        Översikt
      </a>
      <a className="rd-nav-home rd-nav-customers" href="/admin/kundoversikt" aria-current={customers ? 'page' : undefined}>
        Kundöversikt
      </a>
      <a className="rd-nav-home rd-nav-calendar" href="/admin/kampanjkalender" aria-current={calendar ? 'page' : undefined}>
        Kampanjkalender
      </a>
    </>
  )
}
